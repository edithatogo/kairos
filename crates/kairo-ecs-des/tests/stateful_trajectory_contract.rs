//! Stateful trajectory and sealed occupancy controls for consumer qualification.
//!
//! These known answers extend the fixed one-shot schedule fixture. They retain
//! the raw Rust u128/past-time contract separately from the checked C ABI's u64
//! contract, and do not assign host payload or application cascade semantics.

use kairo_ecs_core::Scheduler;
use kairo_ecs_des::{
    DESContext, StagedResourceRuntime, StagedRuntimeError, StagedUsageSource, TrajectoryRequest,
    TrajectoryStep,
};
use kairo_ecs_types::{EntityId, EventKind, ScheduleRequest, SimTime, StepOutcome};
use std::num::NonZeroU128;

fn step(tick: u128, priority: i32, code: u32) -> TrajectoryStep {
    TrajectoryStep::new(
        SimTime::from_ticks(tick),
        priority,
        Some(EntityId::new(u64::from(code), 7)),
        EventKind::custom(code),
    )
}

#[test]
fn budgets_are_per_call_and_new_equal_tick_events_follow_pending_ties() {
    let mut context = DESContext::new(19);
    let first = context.run_trajectory(
        TrajectoryRequest::new(0)
            .with_step(step(20, 0, 200))
            .with_step(step(10, 0, 100))
            .with_step(step(20, -1, 199))
            .with_step(step(20, 0, 201)),
    );
    let original_ids = first.scheduled().to_vec();
    assert_eq!(original_ids.len(), 4);
    assert!(first.dispatched().is_empty());
    assert_eq!(first.final_time().ticks(), 0);
    assert!(first.limit_reached());
    assert_eq!(context.scheduler.stats().pending_events, 4);

    let partial = context.run_trajectory(TrajectoryRequest::new(1));
    assert!(partial.scheduled().is_empty());
    assert_eq!(partial.dispatched()[0].id, original_ids[1]);
    assert_eq!(partial.final_time().ticks(), 10);
    let paused_stats = context.scheduler.stats();
    let pause = context.run_trajectory(TrajectoryRequest::new(0));
    assert!(pause.dispatched().is_empty());
    assert_eq!(context.scheduler.stats(), paused_stats);

    let later = context.run_trajectory(
        TrajectoryRequest::new(2)
            .with_step(step(10, i32::MIN, 99))
            .with_step(step(20, 0, 202)),
    );
    let new_ids = later.scheduled().to_vec();
    assert_eq!(later.dispatched()[0].id, new_ids[0]);
    assert_eq!(later.dispatched()[1].id, original_ids[2]);
    assert_eq!(later.final_time().ticks(), 20);
    let pending = context.scheduler.stats();
    assert_eq!(pending.scheduled_events, 6);
    assert_eq!(pending.dispatched_events, 3);
    assert_eq!(pending.pending_events, 3);

    let rest = context.run_trajectory(TrajectoryRequest::new(u64::MAX));
    let identities = rest
        .dispatched()
        .iter()
        .map(|event| event.id)
        .collect::<Vec<_>>();
    assert_eq!(identities, [original_ids[0], original_ids[3], new_ids[1]]);
    let complete = partial
        .dispatched()
        .iter()
        .chain(later.dispatched())
        .chain(rest.dispatched())
        .map(|event| {
            (
                event.at.ticks(),
                event.priority,
                event.kind.code(),
                event.entity,
            )
        })
        .collect::<Vec<_>>();
    let expected: [(u128, i32, u32); 6] = [
        (10, 0, 100),
        (10, i32::MIN, 99),
        (20, -1, 199),
        (20, 0, 200),
        (20, 0, 201),
        (20, 0, 202),
    ];
    let expected = expected
        .map(|(tick, priority, code)| (tick, priority, code, Some(EntityId::new(code.into(), 7))));
    assert_eq!(complete, expected);
    assert_eq!(rest.outcome(), StepOutcome::Empty);
    assert_eq!(context.scheduler.stats().pending_events, 0);
    assert_eq!(context.scheduler.stats().dispatched_events, 6);
    let final_stats = context.scheduler.stats();
    assert!(context
        .run_trajectory(TrajectoryRequest::new(1))
        .dispatched()
        .is_empty());
    assert_eq!(context.scheduler.stats(), final_stats);
}

#[test]
fn copied_requests_and_returned_records_do_not_alias_future_queue_entries() {
    let mut context = DESContext::new(0);
    let mut submitted = step(12, i32::MAX, 41);
    let pending = context.run_trajectory(TrajectoryRequest::new(0).with_step(submitted));
    submitted.at = SimTime::from_ticks(1);
    submitted.priority = i32::MIN;
    submitted.kind = EventKind::custom(42);
    let dispatched = context.run_trajectory(TrajectoryRequest::new(1));
    assert_eq!(dispatched.dispatched()[0].id, pending.scheduled()[0]);
    assert_eq!(dispatched.dispatched()[0].at.ticks(), 12);
    assert_eq!(dispatched.dispatched()[0].priority, i32::MAX);
    assert_eq!(dispatched.dispatched()[0].kind.code(), 41);
    // A value-copy test concerns native metadata only, not Python deepcopy.
    assert_eq!(submitted.kind.code(), 42);
    context.run_trajectory(TrajectoryRequest::new(1).with_step(step(13, 0, 43)));
    assert_eq!(dispatched.dispatched()[0].at.ticks(), 12);
    assert_eq!(context.scheduler.now().ticks(), 13);
}

#[test]
fn raw_trajectory_retains_its_wide_and_backdated_contract() {
    let mut context = DESContext::new(0);
    let wide = u128::from(u64::MAX) + 1;
    let first = context.run_trajectory(TrajectoryRequest::new(1).with_step(step(wide, 0, 1)));
    assert_eq!(first.final_time().ticks(), wide);
    let past = context.run_trajectory(TrajectoryRequest::new(1).with_step(step(3, 0, 2)));
    assert_eq!(past.final_time().ticks(), 3);
    assert_eq!(past.dispatched()[0].kind.code(), 2);
    let maximum = context.run_trajectory(TrajectoryRequest::new(1).with_step(step(
        u128::MAX,
        i32::MAX,
        u32::MAX,
    )));
    assert_eq!(maximum.final_time().ticks(), u128::MAX);
    // The checked C/Python profile deliberately refuses wider or past times.
}

fn usage_source() -> StagedUsageSource {
    StagedUsageSource {
        run: "stateful-control".into(),
        scenario: "two-units".into(),
        branch: "control".into(),
        engine_revision: "source-under-test".into(),
        model_revision: "known-answer-v1".into(),
        rng_revision: "deterministic-no-rng".into(),
        time_unit: "day".into(),
        ticks_per_time_unit: NonZeroU128::new(10).unwrap(),
    }
}

#[test]
fn occupancy_requires_dispatched_boundaries_and_seals_the_observed_endpoint() {
    let mut runtime = StagedResourceRuntime::new_with_usage(usage_source()).unwrap();
    let actor = runtime.spawn_actor().unwrap();
    let resource = runtime.create_resource_with_unit(2, "bed").unwrap();
    let request = runtime
        .submit_quantity(resource, actor, SimTime::from_ticks(2), 2)
        .unwrap();
    assert_eq!(runtime.run_for(0), Ok(0));
    assert_eq!(runtime.now().ticks(), 0);
    assert_eq!(
        runtime.committed_usage(resource, SimTime::ZERO, SimTime::from_ticks(5)),
        Err(StagedRuntimeError::InvalidUsageWindow)
    );
    assert_eq!(runtime.run_for(1), Ok(1));
    let lease = runtime.request(request).unwrap().lease.unwrap();
    assert_eq!(runtime.resource(resource).unwrap().available, 0);
    assert_eq!(
        runtime.committed_usage(resource, SimTime::ZERO, SimTime::from_ticks(5)),
        Err(StagedRuntimeError::InvalidUsageWindow)
    );

    let mut observation = Scheduler::new();
    observation.schedule(ScheduleRequest {
        at: SimTime::from_ticks(5),
        priority: 0,
        entity: None,
        kind: EventKind::custom(1),
    });
    assert!(matches!(observation.step(), StepOutcome::Dispatched(_)));
    let window = runtime
        .committed_usage_with_schedulers(
            resource,
            SimTime::ZERO,
            SimTime::from_ticks(5),
            &mut [&mut observation],
        )
        .unwrap();
    assert_eq!(window.occupied_unit_ticks, 6); // 2 beds * (5 - 2) ticks.
    assert_eq!(window.quantity_unit, "bed");
    assert_eq!(window.source.ticks_per_time_unit.get(), 10);
    assert_eq!(window.occupancy.len(), 1);
    assert_eq!(window.occupancy[0].quantity, 2);
    assert_eq!(window.occupancy[0].admission.at.ticks(), 2);
    assert_eq!(window.occupancy[0].start.ticks(), 2);
    assert_eq!(window.occupancy[0].end.ticks(), 5);
    assert_eq!(window.occupancy[0].release, None);
    assert_eq!(runtime.now().ticks(), 2);
    let before = runtime.resource(resource).unwrap();
    assert_eq!(
        runtime.release(lease, SimTime::from_ticks(5)),
        Err(StagedRuntimeError::InvalidReleaseTime)
    );
    assert_eq!(
        runtime.submit_quantity(resource, actor, SimTime::from_ticks(5), 1),
        Err(StagedRuntimeError::SubmissionInPast)
    );
    assert_eq!(runtime.resource(resource).unwrap(), before);
    runtime.release(lease, SimTime::from_ticks(7)).unwrap();
    assert_eq!(runtime.run_for(1), Ok(1));
    let later = runtime
        .committed_usage(resource, SimTime::from_ticks(5), SimTime::from_ticks(7))
        .unwrap();
    assert_eq!(later.occupied_unit_ticks, 4);
    assert_eq!(later.occupancy[0].release.unwrap().at.ticks(), 7);
    assert_eq!(window.occupancy[0].release, None);
    assert_eq!(runtime.resource(resource).unwrap().available, 2);
}
