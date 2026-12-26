#![cfg(feature = "engine-checkpoint")]

use std::collections::BTreeMap;

use kairo_ecs_core::Scheduler;
use kairo_ecs_rng::{DeterministicStream, RngCheckpoint};
use kairo_ecs_state::{EntitySnapshot, World};
use kairo_ecs_types::{DispatchedEvent, EntityId, EventId, EventKind, ScheduleRequest, SimTime};

const SERVICE: EventKind = EventKind::custom(1);
const ROUTING: EventKind = EventKind::custom(2);
const A: EntityId = EntityId::new(0, 0);
const B: EntityId = EntityId::new(1, 0);
const SUCCESSOR: EntityId = EntityId::new(1, 1);
const ROOT_SEED: u64 = 78121;
const SINGLE_PREFIX: PrefixRounds = PrefixRounds(1);

#[derive(Clone, Copy, Debug)]
struct PrefixRounds(u32);

impl PrefixRounds {
    fn at(self, fixture_tick: u128) -> u128 {
        fixture_tick + 2 * u128::from(self.0 - 1)
    }

    fn dispatch_count(self) -> usize {
        2 * self.0 as usize
    }
}

type Address = (EntityId, &'static str);
type ExpectedDraw = (u64, u128, EntityId, EventKind, u128);

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
struct Draw {
    event: DispatchedEvent,
    word: u128,
    raw: u64,
}

#[derive(Debug, PartialEq, Eq)]
struct Checkpoint {
    scheduler: Vec<u8>,
    world: Vec<u8>,
    streams: BTreeMap<Address, RngCheckpoint>,
    services: BTreeMap<EntityId, u32>,
    draws: Vec<Draw>,
}

struct Run {
    scheduler: Scheduler,
    world: World,
    streams: BTreeMap<Address, DeterministicStream>,
    services: BTreeMap<EntityId, u32>,
    draws: Vec<Draw>,
}

impl Run {
    fn initial(prefix: PrefixRounds) -> (Self, EventId) {
        let mut world = World::new();
        assert_eq!(world.spawn(), A);
        assert_eq!(world.spawn(), B);
        let mut run = Self {
            scheduler: Scheduler::new(),
            world,
            streams: BTreeMap::new(),
            services: BTreeMap::from([(A, 0), (B, 0)]),
            draws: Vec::new(),
        };
        for round in 1..=prefix.0 {
            let tick = 2 * u128::from(round);
            run.schedule(tick, A, SERVICE);
            run.schedule(tick, B, SERVICE);
        }
        run.schedule(prefix.at(5), A, SERVICE);
        let cancel = run.schedule(prefix.at(5), B, SERVICE);
        (run, cancel)
    }

    fn schedule(&mut self, tick: u128, entity: EntityId, kind: EventKind) -> EventId {
        self.scheduler.schedule(ScheduleRequest {
            at: SimTime::from_ticks(tick),
            priority: 0,
            entity: Some(entity),
            kind,
        })
    }

    fn replace_b(&mut self, pending_service: EventId, routing_tick: u128, prefix: PrefixRounds) {
        assert!(self.scheduler.cancel(pending_service));
        assert!(self.world.despawn(B));
        assert_eq!(self.services.remove(&B), Some(prefix.0));
        let successor = self.world.spawn();
        assert_eq!(successor, SUCCESSOR);
        self.services.insert(successor, 0);
        self.schedule(prefix.at(routing_tick), successor, ROUTING);
        self.schedule(prefix.at(5), successor, SERVICE);
    }

    fn through(&mut self, tick: u128, seed: u64, mut global: Option<&mut DeterministicStream>) {
        while self
            .scheduler
            .peek_next()
            .is_some_and(|next| next.at.ticks() <= tick)
        {
            self.dispatch(seed, global.as_deref_mut());
        }
    }

    fn dispatch(&mut self, seed: u64, global: Option<&mut DeterministicStream>) {
        let event = self.scheduler.step().into_dispatched().unwrap();
        let entity = event.entity.unwrap();
        assert!(self.world.is_alive(entity), "stale dispatch: {event:?}");
        let purpose = match event.kind {
            SERVICE => {
                *self.services.get_mut(&entity).unwrap() += 1;
                "service"
            }
            ROUTING => "routing",
            kind => panic!("unexpected event kind: {kind:?}"),
        };
        let stream = match global {
            Some(stream) => stream,
            None => self
                .streams
                .entry((entity, purpose))
                .or_insert_with(|| DeterministicStream::from_entity_purpose(seed, entity, purpose)),
        };
        let word = stream.word_pos();
        let raw = stream.next_u64();
        self.draws.push(Draw { event, word, raw });
    }

    fn checkpoint(&self) -> Checkpoint {
        Checkpoint {
            scheduler: self.scheduler.checkpoint_json().unwrap(),
            world: self.world.checkpoint_json().unwrap(),
            streams: self
                .streams
                .iter()
                .map(|(&address, stream)| (address, stream.checkpoint()))
                .collect(),
            services: self.services.clone(),
            draws: self.draws.clone(),
        }
    }

    fn restore(saved: &Checkpoint) -> Self {
        Self {
            scheduler: Scheduler::from_checkpoint_json(&saved.scheduler).unwrap(),
            world: World::from_checkpoint_json(&saved.world).unwrap(),
            streams: saved
                .streams
                .iter()
                .map(|(&address, checkpoint)| {
                    (address, DeterministicStream::restore(checkpoint).unwrap())
                })
                .collect(),
            services: saved.services.clone(),
            draws: saved.draws.clone(),
        }
    }

    fn replay(
        seed: u64,
        prefix: PrefixRounds,
        replace_b: bool,
        global: Option<&mut DeterministicStream>,
    ) -> Self {
        let (mut run, cancel) = Self::initial(prefix);
        let mut global = global;
        run.through(prefix.at(2), seed, global.as_deref_mut());
        if replace_b {
            run.replace_b(cancel, 4, prefix);
        }
        run.through(prefix.at(5), seed, global);
        run
    }

    fn assert_tape(&self, prefix: PrefixRounds, suffix: &[ExpectedDraw]) {
        let prefix_len = prefix.dispatch_count();
        assert_eq!(self.draws.len(), prefix_len + suffix.len());
        for (round, pair) in self.draws[..prefix_len]
            .as_chunks::<2>()
            .0
            .iter()
            .enumerate()
        {
            let index = 2 * round as u64;
            let word = u128::from(index);
            let tick = word + 2;
            assert_draw(&pair[0], (index, tick, A, SERVICE, word));
            assert_draw(&pair[1], (index + 1, tick, B, SERVICE, word));
        }
        for (draw, &(index, tick, entity, kind, word)) in
            self.draws[prefix_len..].iter().zip(suffix)
        {
            assert_draw(draw, (index, prefix.at(tick), entity, kind, word));
        }
    }
}

fn assert_draw(draw: &Draw, (index, tick, entity, kind, word): ExpectedDraw) {
    assert_eq!(
        draw.event,
        DispatchedEvent {
            id: EventId::new(index, index as u32),
            at: SimTime::from_ticks(tick),
            priority: 0,
            sequence: index,
            entity: Some(entity),
            kind,
        },
    );
    assert_eq!(draw.word, word);
}

fn verify_replicate(replicate: u64, prefix: PrefixRounds) {
    let seed = DeterministicStream::from_seed_u64(ROOT_SEED, replicate).next_u64();
    let slot = prefix.dispatch_count();
    let pending_a = slot as u64;
    let service_word = slot as u128;
    let (mut prefix_run, cancel) = Run::initial(prefix);
    prefix_run.through(prefix.at(2), seed, None);
    assert_eq!(prefix_run.streams[&(B, "service")].word_pos(), service_word);
    let first_cut = prefix_run.checkpoint();
    drop(prefix_run);

    let mut control = Run::restore(&first_cut);
    let mut intervention = Run::restore(&first_cut);
    intervention.replace_b(cancel, 4, prefix);
    intervention.through(prefix.at(4), seed, None);
    control.through(prefix.at(4), seed, None);
    assert_eq!(control.scheduler.now().ticks(), prefix.at(2));
    assert_eq!(intervention.scheduler.now().ticks(), prefix.at(4));
    let mut control_cut = control.checkpoint();
    let intervention_cut = intervention.checkpoint();
    assert_eq!(control_cut, first_cut, "intervention changed the control");

    intervention = Run::restore(&intervention_cut);
    assert_eq!(intervention.scheduler.now().ticks(), prefix.at(4));
    intervention.through(prefix.at(5), seed, None);
    assert_eq!(
        control.checkpoint(),
        control_cut,
        "intervention advanced the control"
    );
    control = Run::restore(&control_cut);
    assert_eq!(control.scheduler.now().ticks(), prefix.at(2));
    assert_eq!(control.scheduler.pending_events(), 2);
    assert_eq!(intervention.scheduler.stats().cancelled_events, 1);
    control.through(prefix.at(5), seed, None);

    control.assert_tape(
        prefix,
        &[
            (pending_a, 5, A, SERVICE, service_word),
            (pending_a + 1, 5, B, SERVICE, service_word),
        ],
    );
    intervention.assert_tape(
        prefix,
        &[
            (pending_a + 2, 4, SUCCESSOR, ROUTING, 0),
            (pending_a, 5, A, SERVICE, service_word),
            (pending_a + 3, 5, SUCCESSOR, SERVICE, 0),
        ],
    );
    let final_count = prefix.0 + 1;
    assert_eq!(
        control.services,
        BTreeMap::from([(A, final_count), (B, final_count)])
    );
    assert_eq!(
        intervention.services,
        BTreeMap::from([(A, final_count), (SUCCESSOR, 1)])
    );
    assert_eq!(
        control.world.snapshot().entities(),
        &[A, B].map(|id| EntitySnapshot { id })
    );
    assert!(!control.world.is_alive(SUCCESSOR));
    assert_eq!(
        intervention.world.snapshot().entities(),
        &[A, SUCCESSOR].map(|id| EntitySnapshot { id })
    );
    assert!(!intervention.world.is_alive(B));
    assert_eq!(
        control.draws[slot],
        intervention.draws[slot + 1],
        "A diverged across arms"
    );
    assert_ne!(intervention.draws[slot + 2].raw, intervention.draws[1].raw);
    assert!(
        control.checkpoint() == Run::replay(seed, prefix, false, None).checkpoint(),
        "control checkpoint differs from tick-zero replay"
    );
    assert!(
        intervention.checkpoint() == Run::replay(seed, prefix, true, None).checkpoint(),
        "early intervention checkpoint differs from tick-zero replay"
    );

    let cursor = control_cut.streams.get_mut(&(A, "service")).unwrap();
    assert_eq!(cursor.word_pos, service_word);
    cursor.word_pos = 0;
    let mut missing_cursor = Run::restore(&control_cut);
    missing_cursor.through(prefix.at(5), seed, None);
    assert!(missing_cursor.draws[..slot] == control.draws[..slot]);
    assert_eq!(missing_cursor.draws[slot + 1], control.draws[slot + 1]);
    let misdraw = missing_cursor.draws[slot];
    assert_eq!(misdraw.event, control.draws[slot].event);
    assert_eq!(misdraw.word, control.draws[0].word);
    assert_eq!(misdraw.raw, control.draws[0].raw);
    assert_ne!(misdraw.raw, control.draws[slot].raw);

    let mut global = DeterministicStream::from_run_seed(seed);
    let control_global = Run::replay(seed, prefix, false, Some(&mut global.clone()));
    let intervention_global = Run::replay(seed, prefix, true, Some(&mut global));
    assert!(control_global.draws[..slot] == intervention_global.draws[..slot]);
    let control_a = control_global.draws[slot];
    let intervention_a = intervention_global.draws[slot + 1];
    let global_word = 2 * service_word;
    assert_eq!(control_a.event, intervention_a.event);
    assert_eq!(
        (control_a.word, intervention_a.word),
        (global_word, global_word + 2)
    );
    assert_eq!(intervention_global.draws[slot].raw, control_a.raw);
    assert_eq!(intervention_a.raw, control_global.draws[slot + 1].raw);
    assert_ne!(control_a.raw, intervention_a.raw);
}

#[test]
fn checkpoint_branches_match_full_replay_with_addressed_streams() {
    let mut failures = Vec::new();
    for replicate in 9100..9112 {
        if std::panic::catch_unwind(|| verify_replicate(replicate, SINGLE_PREFIX)).is_ok() {
            println!("replicate {replicate}: replay and both RNG controls passed");
        } else {
            eprintln!("replicate {replicate}: oracle failed");
            failures.push(replicate);
        }
    }
    assert!(failures.is_empty(), "failed replicates: {failures:?}");
}

fn schedule_late_trial(run: &mut Run, pending_b: EventId, prefix: PrefixRounds) -> EventId {
    run.replace_b(pending_b, 5, prefix);
    run.schedule(prefix.at(6), SUCCESSOR, SERVICE);
    run.schedule(prefix.at(7), SUCCESSOR, SERVICE)
}

fn replay_late(prefix: PrefixRounds, seed: u64) -> Checkpoint {
    let (mut run, pending_b) = Run::initial(prefix);
    run.through(prefix.at(2), seed, None);
    run.dispatch(seed, None);
    schedule_late_trial(&mut run, pending_b, prefix);
    run.through(prefix.at(6), seed, None);
    run.checkpoint()
}

fn assert_pending_successor(trial: &mut Run, prefix: PrefixRounds, event_id: EventId) {
    assert_eq!(trial.scheduler.pending_events(), 1);
    let next = trial.scheduler.peek_next().unwrap();
    assert_eq!(
        (
            next.id,
            next.sequence,
            next.at,
            next.priority,
            next.entity,
            next.kind,
        ),
        (
            event_id,
            event_id.index,
            SimTime::from_ticks(prefix.at(7)),
            0,
            Some(SUCCESSOR),
            SERVICE,
        ),
    );
}

fn verify_rollback(replicate: u64, prefix: PrefixRounds) {
    let seed = DeterministicStream::from_seed_u64(ROOT_SEED, replicate).next_u64();
    let pending_a = prefix.dispatch_count() as u64;
    let (mut trial, pending_b) = Run::initial(prefix);
    trial.through(prefix.at(2), seed, None);
    let before_tick = trial.checkpoint();
    trial.dispatch(seed, None);
    let between_dispatches = trial.checkpoint();

    let abandoned_event = schedule_late_trial(&mut trial, pending_b, prefix);
    assert!(
        !trial.world.despawn(B),
        "retired handle changed its successor"
    );
    let after_cancellation = trial.checkpoint();
    trial.through(prefix.at(5), seed, None);
    let after_replacement = trial.checkpoint();
    trial.through(prefix.at(6), seed, None);
    trial.assert_tape(
        prefix,
        &[
            (pending_a, 5, A, SERVICE, u128::from(pending_a)),
            (pending_a + 2, 5, SUCCESSOR, ROUTING, 0),
            (pending_a + 3, 5, SUCCESSOR, SERVICE, 0),
            (pending_a + 4, 6, SUCCESSOR, SERVICE, 2),
        ],
    );
    let expected_abandoned_id = pending_a + 5;
    assert_eq!(
        abandoned_event,
        EventId::new(expected_abandoned_id, expected_abandoned_id as u32)
    );
    assert_pending_successor(&mut trial, prefix, abandoned_event);
    assert_eq!(trial.scheduler.stats().cancelled_events, 1);
    assert!(
        trial.checkpoint() == replay_late(prefix, seed),
        "late trial differs from replay"
    );
    drop(trial);

    // Rewind first across the successor's second draw, then across its first.
    for cut in [after_replacement, after_cancellation] {
        let mut trial = Run::restore(&cut);
        drop(cut);
        assert_eq!(trial.scheduler.now().ticks(), prefix.at(5));
        assert!(
            !trial.scheduler.cancel(pending_b),
            "cancelled event returned"
        );
        trial.through(prefix.at(6), seed, None);
        assert_pending_successor(&mut trial, prefix, abandoned_event);
        assert!(
            trial.checkpoint() == replay_late(prefix, seed),
            "late restore differs from replay"
        );
    }

    let mut trial = Run::restore(&between_dispatches);
    drop(between_dispatches);
    let next = trial.scheduler.peek_next().unwrap();
    assert_eq!(
        (next.id, next.at.ticks(), next.entity),
        (pending_b, prefix.at(5), Some(B))
    );
    assert_eq!(trial.scheduler.now().ticks(), prefix.at(5));
    assert_eq!(trial.scheduler.stats().cancelled_events, 0);
    assert!(
        !trial.scheduler.cancel(abandoned_event),
        "abandoned event survived"
    );
    assert!(
        !trial.world.despawn(SUCCESSOR),
        "abandoned generation survived"
    );
    trial.through(prefix.at(5), seed, None);
    assert!(
        trial.checkpoint() == Run::replay(seed, prefix, false, None).checkpoint(),
        "withdrawn trial differs from tick-zero control"
    );
    drop(trial);

    let mut trial = Run::restore(&before_tick);
    drop(before_tick);
    assert_eq!(trial.scheduler.now().ticks(), prefix.at(2));
    trial.replace_b(pending_b, 4, prefix);
    trial.through(prefix.at(5), seed, None);
    assert!(
        trial.checkpoint() == Run::replay(seed, prefix, true, None).checkpoint(),
        "rewound early intervention differs from tick-zero replay"
    );
}

#[test]
fn checkpoint_rollbacks_match_full_replay_across_same_tick_dispatch_and_cancellation() {
    for replicate in 9120..9132 {
        println!("replicate {replicate}: checking same-tick rollback and both policies");
        verify_rollback(replicate, SINGLE_PREFIX);
    }
}

fn verify_matched_workloads(replicates: std::ops::RangeInclusive<u64>) {
    for prefix in [PrefixRounds(1), PrefixRounds(256), PrefixRounds(4096)] {
        let first = replicates.start();
        let last = replicates.end();
        let count = last - first + 1;
        for replicate in replicates.clone() {
            println!("forward depth={} replicate={replicate}", prefix.0);
            verify_replicate(replicate, prefix);
        }
        println!(
            "forward depth={} seeds={first}..={last} exact_outcomes={}",
            prefix.0,
            count * 2
        );
        for replicate in replicates.clone() {
            println!("rollback depth={} replicate={replicate}", prefix.0);
            verify_rollback(replicate, prefix);
        }
        println!(
            "rollback depth={} seeds={first}..={last} exact_outcomes={}",
            prefix.0,
            count * 5
        );
    }
}

#[test]
fn matched_checkpoint_workload_smoke_agrees() {
    verify_matched_workloads(9200..=9207);
}

#[test]
fn held_out_matched_checkpoint_workloads_agree() {
    verify_matched_workloads(9400..=9463);
}

#[cfg(not(test))]
#[path = "../examples/checkpoint_branching_runner/child.rs"]
pub(crate) mod resource_child;
