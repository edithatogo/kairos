# Python binding

Track 06 owns this binding. Simulation execution requires a compiled Rust C ABI
v1 shared library. The Python scheduler and synthetic vector/PettingZoo
environments are retired immediately; they raise `UnsupportedNativeOperation`.
The package can still be imported for DTOs and data conversion without a native
artifact. Such an import reports `metadata_only`, not engine readiness.

## Rust engine

Build the FFI shared library from the repository root with the pinned Rust
and Python toolchains. Until the crate supplies a packaged shared artifact, the
source build route is:

```bash
cargo rustc --locked --release -p kairo-ecs-ffi --lib --crate-type cdylib --message-format=json-render-diagnostics
```

Select the emitted shared-library filename from the `compiler-artifact` JSON
message for `kairo-ecs-ffi`: a `.so` (Linux), `.dylib` (macOS), or `.dll`
(Windows). Cargo output paths can include a hash or `deps/` directory, so CI
should use that emitted path instead of guessing a filename. Set `KAIRO_ECS_FFI_LIBRARY` to its **absolute file path**, or
pass that path to `NativeEngine`. The constructor loads every required symbol
and checks ABI version 1. Missing, invalid or incompatible artifacts raise
`NativeBackendUnavailable`; no fallback executes.

```python
from kairo_ecs import NativeEngine

with NativeEngine() as engine:
    event = engine.schedule_at(5, priority=-1, kind=7)
    assert engine.run_for(1) == 1
    assert engine.current_time_ticks == 5
    assert engine.stats()["dispatched_events"] == 1
```

`NativeEngine` owns and frees its Rust handle. `schedule_at` and
`schedule_after` return opaque integer event handles; `cancel` returns whether a
pending native event was cancelled. `step` reports whether Rust dispatched an
event. `run_for`, `run_until`, and `run_until_or_for` return native dispatched
counts. `reset`, `stats` and the current time delegate to Rust. Calls after
`close` raise `NativeExecutionError`; close is idempotent.

ABI v1 accepts u64 ticks/handles, i32 priorities and u32 event-kind codes. The
adapter rejects out-of-range values instead of truncating them. It does not
provide string event kinds, RNG draws, a model plugin, or vector environments. The old `Scheduler` trace API is not emulated in
Python. These capabilities need Rust APIs and qualification before being
supported.

## Native submission identities and event-log snapshots

The additive native identity symbol lets a caller connect its own payload to
actual dispatched rows without guessing internal IDs or reusing event kinds as
payload identifiers:

```python
from copy import deepcopy
from kairo_ecs import EventStatus, NativeEngine

payload = {"label": "example", "missing_cost": None}
prepared = deepcopy(payload)  # Caller-owned validation/copy before submission.
with NativeEngine() as engine:
    handle, event_id = engine.schedule_at_identified(5, priority=-1, kind=7)
    payloads = {event_id: prepared}
    assert engine.run_for(1) == 1
    snapshot = engine.event_log()  # Requires the Arrow extra (PyArrow).
    dispatched = [row for row in snapshot.records if row.status == EventStatus.DISPATCHED]
    assert payloads[dispatched[0].event_id] == prepared
```

`schedule_at_identified` returns `(opaque_cancellation_handle, EventId)` from one
native admission operation. It has the same exact built-in `int`, u64 time,
i32 priority and u32 kind domain as `schedule_at`. Zero is a valid internal ID
index. Rejected type/range/past-time submissions do not allocate an event. The
old `schedule_at` return type and ABI version 1 are unchanged. Older ABI-v1
libraries still support the old methods; asking one for an absent identity
symbol raises `UnsupportedNativeOperation` before submission.

An `EventId` is scoped to one engine between resets. Different engines and a
reset may reuse its index/generation pair. A consumer must namespace its payload
map and retained snapshots by its own run identity, and start a new map on
reset. Keep the opaque handle for cancellation; do not treat it as an EventId.
The binding transports native metadata and does not store host payloads,
interpret application entity labels, or supply a separate simulation clock.

`event_log()` imports the producer's existing Arrow C Data v2 export and returns
an immutable `EventLogBatch` snapshot. It includes both dispatched and cancelled
records, preserves nullable entity/payload references, and retains the native
log-record sequence. That sequence is recorded-log order, not a reconstruction
of the scheduler's submission sequence. Calls never dispatch events. Snapshots
own copied Python values and survive engine reset/close; this method makes no
zero-copy claim. Calls on a closed engine fail.

The native C ABI has LargeUtf8 strings (64-bit offsets), while the existing
Python DTO's `to_pyarrow_table()` uses Utf8 strings (32-bit offsets). The import
checks the native field order, integer widths, nullability and LargeUtf8 schema
exactly, then copies logical values. The physical schemas and fingerprints are
distinct. Subsequent DTO serialization retains its existing Arrow size limits;
there is no implicit widening or offset truncation. Native C submission leaves
`entity_id` and `payload_ref` null; application metadata remains in the caller's
run-scoped payload map.

This candidate requires exact-revision native/binding qualification before
consumer promotion. The focused native controls are in
`native_tests/test_event_log_identity.py`; they cover payload joins after partial
runs, lifetime across reset/close, refusals, and independent Arrow IPC decoding.

## Data conversion

`EventLogBatch` accepts explicit event DTOs and provides Schema v2 conversion.
PyArrow tables and C Data capsules are backed by real PyArrow arrays; those
arrays are built from host columns. These tests verify data conversion, not a
populated Rust FFI Arrow handoff or end-to-end zero-copy.

## Validation

Metadata, retirement controls and data conversion (from `bindings/python`):

```bash
python -m pytest tests -q
python -m build
python -m pip check
```

**Required native execution gate**, from the repository root after setting the
absolute library path:

```bash
PYTHONPATH=bindings/python python -m unittest discover -s bindings/python/native_tests -v
```

This native suite has no missing-artifact skip and no mock engine. It exercises
scheduling, cancellation, bounded runs, reset, exact u64 ticks, errors and
lifetime closure against Rust. It must run separately from host-only tests in
native CI. Passing host-only tests does not qualify a native release.
