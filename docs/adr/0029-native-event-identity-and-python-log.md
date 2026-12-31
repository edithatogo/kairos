# ADR 0029: Authoritative native event identities and Python log snapshots

## Status

Proposed implementation candidate. Independent compatibility review, declared
native qualification and protected receiving are required before acceptance.

## Context

The supported Python NativeEngine delegates all execution to the Rust C ABI.
It returns opaque cancellation handles and counts. The existing native Arrow
event-log v2 export contains internal generational EventIds, so a consumer
cannot safely join its payloads by assuming an opaque handle equals an internal
ID. Using the u32 event-kind field as an unrestricted payload ID would impose a
different domain and erase the original event-kind meaning.

Track 02 owns FFI and headers. Track 109 owns native adapters. Track 108 records
the prospective consumer qualification and preserves prior accepted receipts.
Digital Equity's application adapter and scientific model remain consumer work.

## Decision

Add the optional ABI-v1 `kairo_ecs_schedule_at_identified` symbol. It returns the
opaque cancellation handle, authoritative internal event index/generation and
status by value. Native admission and identity retrieval share the existing
engine-registry lock. The C layout is two u64 values followed by u32 generation
and the existing status enum. Status must be checked; internal index zero is
valid, while opaque handle zero denotes failure.

Keep existing ABI version, symbols, structures, scheduling order, checked u64
time/i32 priority/u32 kind domain, and `schedule_at` result unchanged. Raw Rust
u128/backdated behavior stays a distinct low-level policy. New Python methods
require their actual native symbols and fail explicitly on older artifacts.
They never emulate dispatch or infer provider identities.

Expose `NativeEngine.schedule_at_identified` as `(int, EventId)` and
`NativeEngine.event_log` as the existing immutable EventLogBatch. The latter
imports the existing populated Arrow C Data export, validates its schema, and
copies values before returning. Native Arrow buffers follow the C Data release
protocol, including failure cleanup; the returned DTO does not retain a native
buffer or engine handle. An empty export remains an empty actual log.

The C ABI physical schema uses LargeUtf8 strings; the existing Python DTO Arrow
serializer uses Utf8. These are explicitly different physical profiles with
equal logical string values for supported data. Validate all native field
names, integer widths and nullability without casting the producer arrays.
Preserve null entity and payload references. Record sequence remains the
producer's log-record order, including cancellation records; it is not relabelled
as submission sequence. There is no zero-copy or fingerprint-equivalence claim.

EventIds are scoped to an engine between resets. Each engine or reset can start
the same index/generation pair, while cancellation handles remain opaque.
Consumers namespace payload maps and snapshots by their own run identity. They
perform any host payload validation and deepcopy before native submission.
No host payload enters the native queue. The binding does not infer application
entity identity, units, scientific limitations, governance holds or publication
authority from a scheduler event; consumers must retain these in their typed
request/result and provenance records.

## Compatibility and qualification

Old ABI-v1 methods must still execute against both the old and new native
library. A missing optional identity symbol must refuse before mutation.
Normal use tests must demonstrate that identical event kinds can have distinct
payload joins, that zero/partial/later runs preserve identities and stable ties,
and that copied snapshots remain unchanged after further dispatch, reset and
close. Benign type, range, past-time and closed-handle refusals must preserve
state. Independent Arrow IPC decoding checks copied logical values, field
widths, order and missingness. Native controls bind struct layout and the
unchanged cancellation contract to the public header.

The existing native Python lane and Rust workspace gates run these tests with
their declared toolchains. Local direct-rustc 1.99.0 diagnostics are useful
execution evidence but do not replace the declared Rust 1.99.1 locked build.
Only the actually executed platform/profile can be qualified; installed
consumer and application cascade qualification remain separate Stage A work.
The previous 603 schedules, 3,840 clocks and occupancy receipts keep their exact
revision and scope. No production retirement follows from this ADR alone.
