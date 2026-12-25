//! Track 70 Phase 2 Task 2.2 — FFI and polyglot consumer acceptance tests for
//! the populated owned Arrow C Data arrays/streams export (populated
//! multi-batch / empty / null / lifetime / release).
//!
//! Dual-mode suite:
//!
//! - **Default features** (no `native-data`): the C Data Interface schema and
//!   array exports remain available without pulling Polars into minimal-core
//!   consumers; feature-absent probes cover stream capabilities that require
//!   `native-data`.
//! - **`--features native-data`**: the populated export implementation from
//!   Task 2.2 replaces those capabilities, so the same file carries real
//!   behavioural acceptance tests.
//!
//! Validation commands (recorded in the track handoff):
//! - `cargo test -p kairo-ecs-ffi --test track70_phase2_ffi_consumers`
//! - `cargo test -p kairo-ecs-ffi --features native-data --test track70_phase2_ffi_consumers`

use kairo_ecs_ffi::{
    kairo_ecs_engine_free, kairo_ecs_engine_new, kairo_ecs_export_event_log_arrow_array,
    kairo_ecs_export_event_log_arrow_schema, kairo_ecs_export_event_log_arrow_stream,
    kairo_ecs_schedule_at, kairo_ecs_step, KairoArrowArray, KairoArrowArrayStream,
    KairoArrowSchema, KairoEcsStatusCode,
};
// `native-data` builds exercise cancellation through the mixed dispatch
// fixture below. Default builds exercise populated arrays without that
// cancellation fixture, so the direct symbol import would be unused there.
#[cfg(feature = "native-data")]
use kairo_ecs_ffi::kairo_ecs_cancel_event;

/// Explicit v2 event-log identifiers required by spec.md ("Replace alpha
/// tabular schemas with explicit v2 identifiers").
const V2_EVENT_LOG_NAME: &str = "kairo_ecs.event_log.v2";
/// Schema v2 event log carries 14 typed columns (see
/// `crates/kairo-ecs-arrow/tests/track70_phase1_native_tables.rs`).
const V2_EVENT_LOG_COLUMNS: i64 = 14;

/// Build an engine with exactly `events` dispatched custom events.
fn dispatched_engine(events: u64) -> u64 {
    let handle = kairo_ecs_engine_new();
    assert_ne!(handle, 0, "engine creation must succeed");
    for tick in 1..=events {
        let event = kairo_ecs_schedule_at(handle, tick * 10, 0, 7);
        assert_ne!(event, 0, "scheduling must return a usable event handle");
        assert_eq!(
            kairo_ecs_step(handle),
            KairoEcsStatusCode::KAIRO_ECS_OK,
            "step must dispatch the scheduled event"
        );
    }
    handle
}

/// The shared Arrow C ABI release-once contract holds on every build: the
/// exported array outlives the engine, and its live release callback invalidates
/// the holder and owned buffers when the consumer invokes it exactly once.
#[test]
fn exported_array_outlives_engine_until_release_callback_invalidates_it() {
    let mut engine_handle = dispatched_engine(1);
    let mut array = KairoArrowArray::default();
    let status = unsafe { kairo_ecs_export_event_log_arrow_array(&mut engine_handle, &mut array) };
    assert_eq!(status, KairoEcsStatusCode::KAIRO_ECS_OK);
    let release = array
        .release
        .expect("export must set an array release callback");
    assert!(!array.private_data.is_null());
    assert_eq!(
        kairo_ecs_engine_free(engine_handle),
        KairoEcsStatusCode::KAIRO_ECS_OK
    );
    assert_eq!(array.length, 1);
    assert!(!array.buffers.is_null());
    // Invoke the live callback. Clearing the pointer here would conceal a
    // callback that fails to invalidate the holder or skips owned cleanup.
    unsafe { release(&mut array) };
    assert!(
        array.release.is_none(),
        "release must invalidate the holder exactly once"
    );
    assert!(
        array.private_data.is_null(),
        "release must clear owned storage"
    );
    assert!(
        array.buffers.is_null(),
        "release must clear buffer pointers"
    );
    assert!(
        array.children.is_null(),
        "release must clear child pointers"
    );
}

/// The C-ABI stream symbol exists in both feature builds for ABI stability;
/// argument validation is therefore shared: null out-pointers and
/// non-positive batch bounds must fail with an explicit argument error
/// instead of dispatching either a fabricated stream or a panic.
#[test]
fn c_stream_symbol_argument_validation_is_explicit() {
    let mut engine_handle = dispatched_engine(1);

    let mut stream = KairoArrowArrayStream::default();
    assert_eq!(
        unsafe {
            kairo_ecs_export_event_log_arrow_stream(&mut engine_handle, 2, core::ptr::null_mut())
        },
        KairoEcsStatusCode::KAIRO_ECS_ERR_INVALID_ARGUMENT,
        "null out_stream must be rejected explicitly"
    );
    assert_eq!(
        unsafe { kairo_ecs_export_event_log_arrow_stream(core::ptr::null_mut(), 2, &mut stream,) },
        KairoEcsStatusCode::KAIRO_ECS_ERR_INVALID_ARGUMENT,
        "null engine pointer must be rejected explicitly"
    );
    assert_eq!(
        unsafe { kairo_ecs_export_event_log_arrow_stream(&mut engine_handle, 0, &mut stream) },
        KairoEcsStatusCode::KAIRO_ECS_ERR_INVALID_ARGUMENT,
        "zero max_batch_rows must be rejected explicitly"
    );
    assert_eq!(
        unsafe { kairo_ecs_export_event_log_arrow_stream(&mut engine_handle, -1, &mut stream) },
        KairoEcsStatusCode::KAIRO_ECS_ERR_INVALID_ARGUMENT,
        "negative max_batch_rows must be rejected explicitly"
    );
    // An explicit failure must never emit a half-initialized importable
    // stream: the callbacks stay unset until a successful export.
    assert!(stream.release.is_none());
    assert_eq!(
        kairo_ecs_engine_free(engine_handle),
        KairoEcsStatusCode::KAIRO_ECS_OK
    );
}

/// The schema and array ABI do not depend on the optional Polars-backed stream
/// feature. Default-feature consumers still receive populated C Data children.
#[test]
fn event_log_array_export_has_populated_children() {
    let mut engine_handle = dispatched_engine(1);
    let mut array = KairoArrowArray::default();
    let status = unsafe { kairo_ecs_export_event_log_arrow_array(&mut engine_handle, &mut array) };

    assert_eq!(status, KairoEcsStatusCode::KAIRO_ECS_OK);
    assert_eq!(array.length, 1);
    assert_eq!(array.n_children, V2_EVENT_LOG_COLUMNS);
    assert!(!array.buffers.is_null());
    assert!(!array.children.is_null());

    let release = array
        .release
        .expect("successful array export must provide a release callback");
    unsafe { release(&mut array) };
    assert!(array.release.is_none());
    assert_eq!(
        kairo_ecs_engine_free(engine_handle),
        KairoEcsStatusCode::KAIRO_ECS_OK
    );
}

/// Schema identifiers and typed children are available in both feature modes.
#[test]
fn event_log_schema_export_uses_v2_typed_children() {
    use core::ffi::CStr;

    let mut schema = KairoArrowSchema::default();
    let status = unsafe { kairo_ecs_export_event_log_arrow_schema(&mut schema) };

    assert_eq!(status, KairoEcsStatusCode::KAIRO_ECS_OK);
    assert!(!schema.name.is_null());
    assert_eq!(
        unsafe { CStr::from_ptr(schema.name) }.to_bytes(),
        V2_EVENT_LOG_NAME.as_bytes()
    );
    assert_eq!(schema.n_children, V2_EVENT_LOG_COLUMNS);
    assert!(!schema.children.is_null());
    for index in 0..schema.n_children as usize {
        let child = unsafe { *schema.children.add(index) };
        assert!(!child.is_null(), "schema child {index} must be present");
        assert!(
            !unsafe { (*child).format }.is_null(),
            "schema child {index} must have a type format"
        );
        assert!(
            !unsafe { (*child).name }.is_null(),
            "schema child {index} must have a name"
        );
    }

    let release = schema
        .release
        .expect("successful schema export must provide a release callback");
    unsafe { release(&mut schema) };
    assert!(schema.release.is_none());
}

#[test]
fn empty_event_log_export_keeps_typed_children() {
    let mut engine_handle = dispatched_engine(0);
    let mut array = KairoArrowArray::default();
    assert_eq!(
        unsafe { kairo_ecs_export_event_log_arrow_array(&mut engine_handle, &mut array) },
        KairoEcsStatusCode::KAIRO_ECS_OK
    );
    assert_eq!(array.length, 0);
    assert_eq!(array.n_children, V2_EVENT_LOG_COLUMNS);
    assert!(!array.children.is_null());
    for index in 0..array.n_children as usize {
        let child = unsafe { *array.children.add(index) };
        assert!(!child.is_null(), "empty export must retain child {index}");
        assert_eq!(unsafe { (*child).length }, 0);
    }
    let release = array.release.expect("empty export must own its children");
    unsafe { release(&mut array) };
    assert!(array.release.is_none());
    assert_eq!(
        kairo_ecs_engine_free(engine_handle),
        KairoEcsStatusCode::KAIRO_ECS_OK
    );
}

#[test]
fn exported_nullable_generational_ids_share_null_validity() {
    let mut engine_handle = dispatched_engine(3);
    let mut array = KairoArrowArray::default();
    assert_eq!(
        unsafe { kairo_ecs_export_event_log_arrow_array(&mut engine_handle, &mut array) },
        KairoEcsStatusCode::KAIRO_ECS_OK
    );
    assert_eq!(array.length, 3);
    assert_eq!(array.n_children, V2_EVENT_LOG_COLUMNS);
    assert!(!array.children.is_null());
    // FFI-scheduled events have no entity; both generational-ID columns
    // must expose the same three null rows in the populated C Data export.
    let mut validity = Vec::new();
    for index in [4, 5] {
        let child = unsafe { *array.children.add(index) };
        assert!(!child.is_null());
        let child = unsafe { &*child };
        assert_eq!(child.length, 3);
        assert_eq!(child.null_count, 3);
        assert_eq!(child.n_buffers, 2);
        assert!(!child.buffers.is_null());
        let bitmap = unsafe { *child.buffers }.cast::<u8>();
        assert!(!bitmap.is_null());
        validity.push(unsafe { *bitmap } & 0b111);
    }
    assert_eq!(validity, [0, 0]);
    let release = array
        .release
        .expect("populated export must own its buffers");
    unsafe { release(&mut array) };
    assert!(array.release.is_none());
    assert_eq!(
        kairo_ecs_engine_free(engine_handle),
        KairoEcsStatusCode::KAIRO_ECS_OK
    );
}

#[cfg(not(feature = "native-data"))]
mod capability_absent {
    use super::*;

    #[test]
    fn event_log_stream_export_requires_native_data_feature() {
        let mut engine_handle = dispatched_engine(1);
        let mut stream = KairoArrowArrayStream::default();
        let status =
            unsafe { kairo_ecs_export_event_log_arrow_stream(&mut engine_handle, 2, &mut stream) };
        assert_eq!(status, KairoEcsStatusCode::KAIRO_ECS_ERR_INVALID_ARGUMENT);
        assert!(stream.release.is_none());
        assert_eq!(
            kairo_ecs_engine_free(engine_handle),
            KairoEcsStatusCode::KAIRO_ECS_OK
        );
    }
}

#[cfg(feature = "native-data")]
mod populated_acceptance {
    use super::*;
    use kairo_ecs_arrow::arrow_c_data::arrow_ffi as abi;
    use kairo_ecs_arrow::arrow_c_data::{
        Array, ArrowDataType as PlDataType, ArrowField as PlField, PrimitiveArray, StructArray,
        Utf8Array,
    };
    use kairo_ecs_arrow::{EVENT_LOG_FIELDS_V2, EVENT_LOG_STREAM_V2};

    fn read_u64(child: &dyn Array, name: &str) -> PrimitiveArray<u64> {
        child
            .as_any()
            .downcast_ref::<PrimitiveArray<u64>>()
            .unwrap_or_else(|| panic!("{name} must be a UInt64 array"))
            .clone()
    }

    fn read_u32(child: &dyn Array, name: &str) -> PrimitiveArray<u32> {
        child
            .as_any()
            .downcast_ref::<PrimitiveArray<u32>>()
            .unwrap_or_else(|| panic!("{name} must be a UInt32 array"))
            .clone()
    }

    fn read_i32(child: &dyn Array, name: &str) -> PrimitiveArray<i32> {
        child
            .as_any()
            .downcast_ref::<PrimitiveArray<i32>>()
            .unwrap_or_else(|| panic!("{name} must be an Int32 array"))
            .clone()
    }

    fn read_string(child: &dyn Array, name: &str) -> Utf8Array<i64> {
        child
            .as_any()
            .downcast_ref::<Utf8Array<i64>>()
            .unwrap_or_else(|| panic!("{name} must export as LargeUtf8"))
            .clone()
    }

    fn child_position(name: &str) -> usize {
        EVENT_LOG_FIELDS_V2
            .iter()
            .position(|f| f.name == name)
            .unwrap_or_else(|| panic!("contract must declare {name}"))
    }

    /// Import the populated export through the independent polars-arrow
    /// reader and run `body` on the resulting v2 struct; the import consumes
    /// (releases exactly once) the export's private data.
    fn with_imported_array(
        array: KairoArrowArray,
        dtype: PlDataType,
        body: impl FnOnce(&StructArray),
    ) {
        // SAFETY: `KairoArrowArray` and `abi::ArrowArray` are ABI-compatible
        // mirror structs of the Arrow C data interface (identical repr(C)
        // field order and types); the move transfers the owned release
        // callback and its private data unchanged.
        let mirror = unsafe { core::mem::transmute::<KairoArrowArray, abi::ArrowArray>(array) };
        // SAFETY: the export came from the populated export backed by valid
        // polars-arrow C data interface storage, and `dtype` is the dtype of
        // the independently imported v2 schema field, so the pair is valid
        // per the C data interface contract. The import consumes (releases
        // exactly once) the export's private data.
        let imported = unsafe { abi::import_array_from_c(mirror, dtype) }
            .expect("populated export must import into an independent consumer");
        let imported = imported
            .as_any()
            .downcast_ref::<StructArray>()
            .expect("event log export must import as the v2 struct");
        body(imported);
    }

    /// Independently import the canonical v2 schema through the C ABI.
    fn import_event_log_field(schema: &KairoArrowSchema) -> PlField {
        // SAFETY: ABI-compatible mirror structs (schema layout is fixed by
        // the Arrow C data interface; see the bridge rationale in
        // kairo-ecs-ffi `bridge_arrow_schema`).
        let mirror =
            unsafe { core::mem::transmute::<&KairoArrowSchema, &abi::ArrowSchema>(schema) };
        // SAFETY: the export was produced by polars-arrow's export_field_to_c
        // from the canonical v2 field, satisfying import_field_from_c's
        // validity requirements.
        unsafe { abi::import_field_from_c(mirror) }
            .expect("populated schema export must import into an independent consumer")
    }

    fn import_event_log_dtype(schema: &KairoArrowSchema) -> PlDataType {
        import_event_log_field(schema).dtype.clone()
    }

    fn assert_field_contract(field: &PlField) {
        assert_eq!(field.name.as_str(), V2_EVENT_LOG_NAME);
        let children = match &field.dtype {
            PlDataType::Struct(children) => children,
            other => panic!("v2 field must be a struct, got {other:?}"),
        };
        assert_eq!(children.len() as i64, V2_EVENT_LOG_COLUMNS);
        for (child, contract) in children.iter().zip(EVENT_LOG_FIELDS_V2) {
            assert_eq!(child.name.as_str(), contract.name);
            assert_eq!(
                child.is_nullable, contract.nullable,
                "nullability of {} must follow the v2 contract",
                contract.name
            );
        }
    }

    #[test]
    fn populated_array_export_carries_populated_v2_children() {
        let mut engine_handle = dispatched_engine(2);
        let mut array = KairoArrowArray::default();
        let status =
            unsafe { kairo_ecs_export_event_log_arrow_array(&mut engine_handle, &mut array) };
        assert_eq!(status, KairoEcsStatusCode::KAIRO_ECS_OK);
        assert_eq!(array.length, 2, "one row per actually dispatched event");
        assert_eq!(
            array.n_children, 14,
            "populated export must carry 14 typed children"
        );
        assert!(
            !array.buffers.is_null(),
            "populated export must carry real buffers"
        );

        let mut schema = KairoArrowSchema::default();
        assert_eq!(
            unsafe { kairo_ecs_export_event_log_arrow_schema(&mut schema) },
            KairoEcsStatusCode::KAIRO_ECS_OK
        );
        let field = import_event_log_field(&schema);
        assert_field_contract(&field);

        with_imported_array(array, import_event_log_dtype(&schema), |imported| {
            assert_eq!(imported.len(), 2);
            let values = imported.values();
            assert_eq!(values.len(), EVENT_LOG_FIELDS_V2.len());

            // Event identity survives the C ABI boundary; the scheduler numbers
            // event ids from zero in schedule order.
            let indices = read_u64(
                values[child_position("event_id_index")].as_ref(),
                "event_id_index",
            );
            assert_eq!(indices.value(0), 0);
            assert_eq!(indices.value(1), 1);

            // Scheduled ticks (10, 20) live in the full-range v2 tick limbs.
            let ticks_lo = read_u64(
                values[child_position("time_ticks_lo")].as_ref(),
                "time_ticks_lo",
            );
            assert_eq!((ticks_lo.value(0), ticks_lo.value(1)), (10, 20));
            let ticks_hi = read_u64(
                values[child_position("time_ticks_hi")].as_ref(),
                "time_ticks_hi",
            );
            assert_eq!((ticks_hi.value(0), ticks_hi.value(1)), (0, 0));

            // Priorities, dispatch-order sequences and kinds.
            let priorities = read_i32(values[child_position("priority")].as_ref(), "priority");
            assert_eq!((priorities.value(0), priorities.value(1)), (0, 0));
            let sequences = read_u64(values[child_position("sequence")].as_ref(), "sequence");
            assert_eq!((sequences.value(0), sequences.value(1)), (0, 1));
            let kinds = read_string(values[child_position("event_kind")].as_ref(), "event_kind");
            assert_eq!(kinds.value(0), "custom:7");
            assert_eq!(kinds.value(1), "custom:7");
            let statuses = read_string(values[child_position("status")].as_ref(), "status");
            assert_eq!(statuses.value(0), "dispatched");
            assert_eq!(statuses.value(1), "dispatched");
        });
    }

    #[test]
    fn empty_export_stays_schema_valid_for_independent_consumers() {
        let mut engine_handle = dispatched_engine(0);
        let mut array = KairoArrowArray::default();
        let status =
            unsafe { kairo_ecs_export_event_log_arrow_array(&mut engine_handle, &mut array) };
        assert_eq!(status, KairoEcsStatusCode::KAIRO_ECS_OK);
        assert_eq!(array.length, 0, "empty engine must export length 0");

        let mut schema = KairoArrowSchema::default();
        assert_eq!(
            unsafe { kairo_ecs_export_event_log_arrow_schema(&mut schema) },
            KairoEcsStatusCode::KAIRO_ECS_OK
        );
        let field = import_event_log_field(&schema);
        assert_field_contract(&field);

        with_imported_array(array, import_event_log_dtype(&schema), |imported| {
            assert_eq!(imported.len(), 0);
            assert_eq!(
                imported.values().len() as i64,
                V2_EVENT_LOG_COLUMNS,
                "empty export must still carry the complete typed schema"
            );
            assert!(imported.values().iter().all(|child| child.is_empty()));
        });
    }

    #[test]
    fn nullable_generational_ids_null_together_in_populated_export() {
        // The FFI scheduling surface carries no entity, so every row leaves
        // the nullable generational ID columns null together.
        let mut engine_handle = dispatched_engine(3);
        let mut array = KairoArrowArray::default();
        assert_eq!(
            unsafe { kairo_ecs_export_event_log_arrow_array(&mut engine_handle, &mut array) },
            KairoEcsStatusCode::KAIRO_ECS_OK
        );

        let mut schema = KairoArrowSchema::default();
        assert_eq!(
            unsafe { kairo_ecs_export_event_log_arrow_schema(&mut schema) },
            KairoEcsStatusCode::KAIRO_ECS_OK
        );

        with_imported_array(array, import_event_log_dtype(&schema), |imported| {
            let values = imported.values();
            let entity_index = read_u64(
                values[child_position("entity_id_index")].as_ref(),
                "entity_id_index",
            );
            let entity_gen = read_u32(
                values[child_position("entity_id_gen")].as_ref(),
                "entity_id_gen",
            );
            assert_eq!(
                entity_index.null_count(),
                imported.len(),
                "entity index must be null for every entity-less FFI row"
            );
            assert_eq!(
                entity_gen.null_count(),
                imported.len(),
                "entity generation must null together with entity index"
            );
        });
    }

    #[test]
    fn mixed_dispatch_and_cancellation_export_with_monotonic_sequences() {
        let handle = kairo_ecs_engine_new();
        assert_ne!(handle, 0);
        let first = kairo_ecs_schedule_at(handle, 10, 0, 7);
        assert_ne!(first, 0);
        let cancelled_event = kairo_ecs_schedule_at(handle, 20, 0, 9);
        assert_ne!(cancelled_event, 0);

        assert_eq!(
            kairo_ecs_step(handle),
            KairoEcsStatusCode::KAIRO_ECS_OK,
            "step must dispatch the first scheduled event"
        );
        assert_eq!(
            kairo_ecs_cancel_event(handle, cancelled_event),
            KairoEcsStatusCode::KAIRO_ECS_OK,
            "cancellation must succeed for a scheduled event"
        );

        let mut engine_handle = handle;
        let mut array = KairoArrowArray::default();
        assert_eq!(
            unsafe { kairo_ecs_export_event_log_arrow_array(&mut engine_handle, &mut array) },
            KairoEcsStatusCode::KAIRO_ECS_OK
        );
        assert_eq!(
            array.length, 2,
            "dispatched and cancelled records both export"
        );

        let mut schema = KairoArrowSchema::default();
        assert_eq!(
            unsafe { kairo_ecs_export_event_log_arrow_schema(&mut schema) },
            KairoEcsStatusCode::KAIRO_ECS_OK
        );

        with_imported_array(array, import_event_log_dtype(&schema), |imported| {
            let values = imported.values();

            // Provenance order: dispatched records first (dispatch order), then
            // cancelled records (cancellation order), with a monotonic sequence.
            let statuses = read_string(values[child_position("status")].as_ref(), "status");
            assert_eq!(statuses.value(0), "dispatched");
            assert_eq!(statuses.value(1), "cancelled");
            let kinds = read_string(values[child_position("event_kind")].as_ref(), "event_kind");
            assert_eq!(kinds.value(0), "custom:7");
            assert_eq!(kinds.value(1), "custom:9");
            let sequences = read_u64(values[child_position("sequence")].as_ref(), "sequence");
            assert_eq!(sequences.value(0), 0);
            assert_eq!(sequences.value(1), 1);
            let ticks_lo = read_u64(
                values[child_position("time_ticks_lo")].as_ref(),
                "time_ticks_lo",
            );
            assert_eq!((ticks_lo.value(0), ticks_lo.value(1)), (10, 20));
        });
    }

    #[test]
    fn multi_batch_stream_export_windows_bounded_batches() {
        let engine_handle = dispatched_engine(3);

        let stream = kairo_ecs_ffi::export_event_log_arrow_stream(engine_handle, 2)
            .expect("native-data stream export must succeed at the Rust surface");
        // SAFETY: the exported stream was produced by polars-arrow's
        // export_iterator over valid populated struct arrays; try_new
        // validates the invariants it relies on.
        let mut reader = unsafe { abi::ArrowArrayStreamReader::try_new(Box::new(stream)) }
            .expect("stream reader must construct");
        assert_eq!(
            reader.field().name.as_str(),
            EVENT_LOG_STREAM_V2,
            "stream must carry the explicit v2 schema identifier"
        );

        let mut batch_lengths = Vec::new();
        loop {
            // SAFETY: the reader was constructed from a valid C stream
            // produced by the populated export; next assumes C data interface
            // conformant producer output.
            let next = unsafe { reader.next() };
            let Some(result) = next else { break };
            let imported = result.expect("stream batches must import");
            let struct_batch = imported
                .as_any()
                .downcast_ref::<StructArray>()
                .expect("stream batches must be struct arrays");
            assert_eq!(struct_batch.values().len(), EVENT_LOG_FIELDS_V2.len());
            batch_lengths.push(struct_batch.len());
        }
        assert_eq!(
            batch_lengths,
            vec![2, 1],
            "3 dispatched events at max_batch_rows=2 must window into bounded batches"
        );
    }

    #[test]
    fn populated_export_survives_engine_free_until_release_once() {
        let exported = {
            let mut engine_handle = dispatched_engine(1);
            let mut array = KairoArrowArray::default();
            assert_eq!(
                unsafe { kairo_ecs_export_event_log_arrow_array(&mut engine_handle, &mut array) },
                KairoEcsStatusCode::KAIRO_ECS_OK
            );
            assert_eq!(
                kairo_ecs_engine_free(engine_handle),
                KairoEcsStatusCode::KAIRO_ECS_OK
            );
            array
            // Engine destroyed here: the export buffers must stay valid.
        };

        let mut schema = KairoArrowSchema::default();
        assert_eq!(
            unsafe { kairo_ecs_export_event_log_arrow_schema(&mut schema) },
            KairoEcsStatusCode::KAIRO_ECS_OK
        );

        with_imported_array(exported, import_event_log_dtype(&schema), |imported| {
            assert_eq!(
                imported.len(),
                1,
                "populated buffers outlive engine destruction"
            );
            let ticks_lo = read_u64(
                imported.values()[child_position("time_ticks_lo")].as_ref(),
                "time_ticks_lo",
            );
            assert_eq!(ticks_lo.value(0), 10);
        });
    }

    #[test]
    fn c_stream_symbol_exports_bounded_batches_for_independent_consumers() {
        let mut engine_handle = dispatched_engine(3);
        let mut mirror = KairoArrowArrayStream::default();
        assert_eq!(
            unsafe { kairo_ecs_export_event_log_arrow_stream(&mut engine_handle, 2, &mut mirror) },
            KairoEcsStatusCode::KAIRO_ECS_OK,
            "native-data builds must expose the populated stream through the C symbol"
        );
        assert!(
            mirror.release.is_some(),
            "export must set the stream release callback"
        );

        // SAFETY: `KairoArrowArrayStream` and `abi::ArrowArrayStream` are
        // ABI-compatible mirror structs of the Arrow C Stream Interface
        // (identical repr(C) field order); the move transfers the owned
        // callbacks and private data unchanged, exactly as the array bridge.
        let stream =
            unsafe { core::mem::transmute::<KairoArrowArrayStream, abi::ArrowArrayStream>(mirror) };
        // SAFETY: the stream was produced by polars-arrow's export_iterator
        // over valid populated struct arrays through the C export symbol;
        // try_new validates the invariants it relies on.
        let mut reader = unsafe { abi::ArrowArrayStreamReader::try_new(Box::new(stream)) }
            .expect("stream reader must construct through the C-ABI export");
        assert_eq!(
            reader.field().name.as_str(),
            EVENT_LOG_STREAM_V2,
            "the C-ABI stream must carry the explicit v2 schema identifier"
        );

        let mut batch_lengths = Vec::new();
        loop {
            // SAFETY: the reader wraps a valid C stream conformant with the
            // Arrow C Stream Interface.
            let next = unsafe { reader.next() };
            let Some(result) = next else { break };
            let batch = result.expect("stream batches must import");
            let struct_batch = batch
                .as_any()
                .downcast_ref::<StructArray>()
                .expect("stream batches must be struct arrays");
            assert_eq!(struct_batch.values().len(), EVENT_LOG_FIELDS_V2.len());
            batch_lengths.push(struct_batch.len());
        }
        // Bounded windowing holds through the C ABI; dropping the reader
        // released the stream exactly once (ArrowArrayStreamReader::Drop).
        assert_eq!(
            batch_lengths,
            vec![2, 1],
            "3 dispatched events at max_batch_rows=2 must window into bounded batches"
        );
    }
}
