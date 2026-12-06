use kairo_ecs_core::Scheduler;
use kairo_ecs_des::Resource;
use kairo_ecs_types::{EntityId, EventId, EventKind, ScheduleRequest, SimTime, StepOutcome};

const ARRIVAL: u32 = 1;
const FINISH: u32 = 2;
const WITHDRAW: u32 = 3;
const PARCEL: [char; 6] = ['A', 'B', 'C', 'D', 'E', 'X'];
const DURATION: [u128; 6] = [4, 3, 1, 1, 2, 0];

fn schedule(
    scheduler: &mut Scheduler,
    tick: u128,
    priority: i32,
    kind: u32,
    parcel: usize,
) -> EventId {
    scheduler.schedule(ScheduleRequest {
        at: SimTime::from_ticks(tick),
        priority,
        kind: EventKind::custom(kind),
        entity: Some(EntityId::new(parcel as u64, 0)),
    })
}

fn main() {
    let mut scheduler = Scheduler::new();
    let mut dock = Resource::new("loading dock", 1);
    let mut arrivals = [None; PARCEL.len()];
    let mut finishes = [None; PARCEL.len()];
    let mut active = None;

    for (parcel, tick, priority) in [
        (0, 1, 0),   // A
        (1, 2, 0),   // B
        (2, 2, 0),   // C
        (4, 5, 0),   // E books before D
        (3, 5, 0),   // D has the lower entity identity
        (5, 5, -40), // X would have dispatched first at tick 5
    ] {
        arrivals[parcel] = Some(schedule(&mut scheduler, tick, priority, ARRIVAL, parcel));
    }
    let withdrawal = schedule(&mut scheduler, 3, 0, WITHDRAW, 5);

    println!("tick,sequence,parcel,action,active,waiting,available");
    loop {
        let event = match scheduler.step() {
            StepOutcome::Dispatched(event) => event,
            StepOutcome::Empty => break,
            StepOutcome::LimitReached => panic!("a single step cannot report a run limit"),
        };
        let tick = event.at.ticks();
        let entity = event.entity.expect("each dock event belongs to a parcel");
        let parcel = entity.index as usize;
        let mut admit = None;
        let action = match event.kind.code() {
            ARRIVAL => {
                assert_ne!(parcel, 5, "the withdrawn parcel reached the dock");
                assert_eq!(Some(event.id), arrivals[parcel].take());
                if dock.request(entity) {
                    assert!(active.is_none());
                    admit = Some(parcel);
                    "admit"
                } else {
                    assert!(active.is_some());
                    "queue"
                }
            }
            FINISH => {
                assert_eq!(Some(event.id), finishes[parcel].take());
                assert_eq!(active.take(), Some(parcel));
                admit = dock.release().map(|next| next.index as usize);
                "finish"
            }
            WITHDRAW => {
                assert_eq!(event.id, withdrawal);
                assert_eq!(parcel, 5);
                let pending = arrivals[parcel].take().expect("pending withdrawal target");
                assert!(scheduler.cancel(pending));
                assert!(!scheduler.cancel(pending));
                "withdraw"
            }
            kind => panic!("unexpected dock event code {kind}"),
        };
        if let Some(next) = admit {
            active = Some(next);
            assert!(finishes[next].is_none());
            finishes[next] = Some(schedule(
                &mut scheduler,
                tick + DURATION[next],
                -10,
                FINISH,
                next,
            ));
        }
        assert!(
            !scheduler.cancel(event.id),
            "dispatched event remained live"
        );
        assert_eq!(dock.available_count(), u64::from(active.is_none()));
        let active_parcel = active.map_or('-', |next| PARCEL[next]);
        println!(
            "{tick},{},{},{action},{active_parcel},{},{}",
            event.sequence,
            PARCEL[parcel],
            dock.queue_length(),
            dock.available_count()
        );
    }

    assert!(arrivals.iter().all(Option::is_none));
    assert!(finishes.iter().all(Option::is_none));
    let stats = scheduler.stats();
    println!(
        "final,{},{},{},{},{}",
        stats.now.ticks(),
        stats.scheduled_events,
        stats.dispatched_events,
        stats.cancelled_events,
        stats.pending_events
    );
}
