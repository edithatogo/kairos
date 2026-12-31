//! Native optional ABI v1 identities, admission refusal and legacy compatibility.

use kairo_ecs_ffi::{
    kairo_ecs_cancel_event, kairo_ecs_engine_free, kairo_ecs_engine_new, kairo_ecs_engine_reset,
    kairo_ecs_ffi_version, kairo_ecs_run_for, kairo_ecs_schedule_at,
    kairo_ecs_schedule_at_identified, kairo_ecs_stats, KairoEcsScheduledIdentity,
    KairoEcsStatusCode,
};

const OK: KairoEcsStatusCode = KairoEcsStatusCode::KAIRO_ECS_OK;

#[test]
fn identified_submission_preserves_legacy_scheduling_and_cancellation() {
    let engine = kairo_ecs_engine_new();
    assert_ne!(engine, 0);
    assert_eq!(kairo_ecs_ffi_version(), 1);
    let first = kairo_ecs_schedule_at_identified(engine, 20, i32::MAX, u32::MAX);
    assert_eq!(first.status, OK);
    assert_ne!(first.event_handle, 0);
    assert_eq!((first.event_id_index, first.event_id_gen), (0, 0));
    let legacy = kairo_ecs_schedule_at(engine, 10, i32::MIN, 0);
    assert_ne!(legacy, 0);
    let third = kairo_ecs_schedule_at_identified(engine, 20, i32::MAX, u32::MAX);
    assert_eq!(third.status, OK);
    assert_eq!((third.event_id_index, third.event_id_gen), (2, 2));
    assert_ne!(third.event_handle, first.event_handle);
    let pending = kairo_ecs_stats(engine);
    assert_eq!(pending.scheduled_events, 3);
    assert_eq!(pending.pending_events, 3);
    assert_eq!(kairo_ecs_run_for(engine, 0), OK);
    assert_eq!(kairo_ecs_stats(engine), pending);
    assert_eq!(kairo_ecs_run_for(engine, 1), OK);
    assert_eq!(kairo_ecs_stats(engine).now_ticks, 10);
    assert_eq!(
        kairo_ecs_cancel_event(engine, legacy),
        KairoEcsStatusCode::KAIRO_ECS_ERR_NOT_FOUND
    );
    assert_eq!(kairo_ecs_run_for(engine, 1), OK);
    assert_eq!(
        kairo_ecs_cancel_event(engine, first.event_handle),
        KairoEcsStatusCode::KAIRO_ECS_ERR_NOT_FOUND
    );
    assert_eq!(kairo_ecs_cancel_event(engine, third.event_handle), OK);
    let done = kairo_ecs_stats(engine);
    assert_eq!(done.dispatched_events, 2);
    assert_eq!(done.cancelled_events, 1);
    assert_eq!(done.pending_events, 0);
    assert_eq!(kairo_ecs_engine_free(engine), OK);
}

#[test]
fn identified_admission_refuses_past_and_closed_engines_without_consuming_ids() {
    let engine = kairo_ecs_engine_new();
    let first = kairo_ecs_schedule_at_identified(engine, 5, 0, 0);
    assert_eq!(first.status, OK);
    assert_eq!(kairo_ecs_run_for(engine, 1), OK);
    let before = kairo_ecs_stats(engine);
    let refused = kairo_ecs_schedule_at_identified(engine, 4, 0, 0);
    assert_eq!(
        refused.status,
        KairoEcsStatusCode::KAIRO_ECS_ERR_INVALID_ARGUMENT
    );
    assert_eq!(refused.event_handle, 0);
    assert_eq!(kairo_ecs_stats(engine), before);
    let maximum = kairo_ecs_schedule_at_identified(engine, u64::MAX, i32::MIN, u32::MAX);
    assert_eq!(maximum.status, OK);
    assert_eq!(maximum.event_id_index, 1);
    assert_eq!(kairo_ecs_run_for(engine, 1), OK);
    assert_eq!(kairo_ecs_stats(engine).now_ticks, u64::MAX);
    assert_eq!(kairo_ecs_engine_free(engine), OK);
    let closed = kairo_ecs_schedule_at_identified(engine, 0, 0, 0);
    assert_ne!(closed.status, OK);
    assert_eq!(closed.event_handle, 0);
}

#[test]
fn native_event_id_namespace_is_per_engine_and_reset_while_handles_stay_opaque() {
    let first = kairo_ecs_engine_new();
    let second = kairo_ecs_engine_new();
    let one = kairo_ecs_schedule_at_identified(first, 1, 0, 0);
    let two = kairo_ecs_schedule_at_identified(second, 1, 0, 0);
    assert_eq!(one.status, OK);
    assert_eq!(two.status, OK);
    assert_eq!(
        (one.event_id_index, one.event_id_gen),
        (two.event_id_index, two.event_id_gen)
    );
    assert_ne!(one.event_handle, two.event_handle);
    assert_eq!(kairo_ecs_engine_reset(first), OK);
    let next_run = kairo_ecs_schedule_at_identified(first, 1, 0, 0);
    assert_eq!(next_run.status, OK);
    assert_eq!(
        (next_run.event_id_index, next_run.event_id_gen),
        (one.event_id_index, one.event_id_gen)
    );
    assert_ne!(next_run.event_handle, one.event_handle);
    assert_eq!(
        kairo_ecs_cancel_event(first, one.event_handle),
        KairoEcsStatusCode::KAIRO_ECS_ERR_NOT_FOUND
    );
    assert_eq!(
        kairo_ecs_cancel_event(second, one.event_handle),
        KairoEcsStatusCode::KAIRO_ECS_ERR_NOT_FOUND
    );
    assert_eq!(kairo_ecs_stats(first).pending_events, 1);
    assert_eq!(kairo_ecs_stats(second).pending_events, 1);
    assert_eq!(kairo_ecs_engine_free(first), OK);
    assert_eq!(kairo_ecs_engine_free(second), OK);
}

#[test]
fn identified_result_layout_matches_the_additive_c_header() {
    assert_eq!(std::mem::size_of::<KairoEcsScheduledIdentity>(), 24);
    assert_eq!(
        std::mem::offset_of!(KairoEcsScheduledIdentity, event_handle),
        0
    );
    assert_eq!(
        std::mem::offset_of!(KairoEcsScheduledIdentity, event_id_index),
        8
    );
    assert_eq!(
        std::mem::offset_of!(KairoEcsScheduledIdentity, event_id_gen),
        16
    );
    assert_eq!(std::mem::offset_of!(KairoEcsScheduledIdentity, status), 20);
}
