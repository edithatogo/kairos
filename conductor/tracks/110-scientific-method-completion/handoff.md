# Handoff

Updated 27 November 2026. Status **In Progress**.

## API inventory and downstream replay — 27 November 2026

The [inventory](inventory.md) binds S01–S17 to the named owner, public
API, observed caller, method version, admitted range and frozen oracle.
Historical GPU, distributed, FMI, I/O, debugger and hybrid results retain
their original source and scope. The [replay receipt](evidence/inventory-replay-20261127.json)
records the fresh Rust 1.99.1/macOS ARM64 runs, input and lock hashes, and
command exits.

- **Paignia** `dbc647c9` passed 11 native admission, checkpoint and RNG
  tests with its `235e6a3` pin and 11 with the extracted Kairos `7cd0b182`.
  A separate trace readback compared 64 seeds for each of the entity and
  comparison streams. All 128 records matched byte for byte through chance,
  action, native dispatch and scheduler counters. The tests also check
  sibling policy and queue isolation and typed rejection before scheduler
  mutation. This is in-process replay with a fresh scheduler per restore.
- **CareOps ED** `13e54f0e` passed the nominal scenario's same-seed replay
  and 1/2/4-worker equivalence on its recorded `07410266` provider and the
  scratch Kairos `7cd0b182` candidate. The recorded pin passed all eight
  arrival tests. The candidate passed seven and failed the frozen
  seed-11 SplitMix64 golden. Fresh processes for each provider replayed
  its own five arrival records exactly. The recorded provider's ticks are
  `[5, 5, 6, 9, 9]`, and the ChaCha8 candidate's are `[1, 3, 3, 6, 8]`.
  Keep the recorded pin and golden for historical trajectories. A CareOps
  migration needs a versioned new arrival profile and receiving acceptance.
- **Standalone cohort and method oracles** passed. Its seven checks cover
  paired-arm replay, reconvergence, analytic competing risks and typed IPC.
  The 14 source tests for Sobol, sensitivity, CRN and ABC-SMC and 11
  analytical hazard and clock-replay tests passed. The fixed-batch scorer
  also passed serial/parallel parity through its retained interface. The
  legacy Sobol trajectory and existing arrival and method goldens retain
  their identity.

The consumer experiments used copies of committed sources. Paignia's four
provider paths and CareOps' extracted provider were selected in isolated
consumer directories. Both candidate dependency graphs resolved within
the input locks by package name, version, source and checksum. The
candidate CareOps graph first rejected the existing lock, then built with
the bounded scratch resolution.

The independent review reconstructed the Paignia traces from the raw
logs, verified the CareOps golden rejection and reconciled the method
counts. The review corrections identify the Paignia profile caller, the
optimistic runtime, hierarchy, spawning and egress callers, the FMI impact
window, the ABC tolerance bounds and the streaming alias migration. The
next-phase decision is to integrate the completed Phase 0 inventory and
continue Phase 1 with the CareOps migration boundary recorded.

Wider debugger workloads and general hybrid synchronization remain open.
Browser transport requires a live endpoint and an agreed protocol for
recovery and commands. [Browser transport decision](../103-tungstenite-transport/handoff.md#downstream-evidence-and-entry-decision).

## S17 boundary arrival horizon — 27 November 2026

`BoundaryChannel::depart` accepts an arrival at the largest representable
tick. When the sampled delay would overflow, it returns
`BoundaryError::ArrivalOverflow` and preserves the transfer, capacity,
wakeup preview and caller's random stream.
[Arrival contract and migration](../../../docs/design/boundary-channels.md#7-arrival-tick-overflow)

The seed-17 fixture starts the stream mid-buffer. It compares a departure
that arrives exactly at `u128::MAX` with a departure one tick later. The
first case consumes the same draw as direct sampling. The second preserves
the reserved envelope, the original checkpoint and the next raw draw.
The baseline regression panicked on the unchecked addition and exited `101`.
[Boundary fixture](../../../crates/kairo-ecs-des/tests/boundary_channel_transit_delay.rs)

Review replaced the stream clone with the existing cursor and seek
operations so only overflow rewinds the stream. The migration note now
describes cancellation or routing through a different channel.
Independent review accepted `42c88eb0c03e8cc7b9d1109211fc3885bf2e7a14` after
rerunning 17 tests across boundary transit, native ABM, and entity and
staged resource conservation. All passed.

The workspace-root commands below exited `0` on macOS ARM64 with Rust and
Cargo 1.99.1. The DES and ABM suite passed 126 tests.

```sh
cargo test --locked --offline -j 4 -p kairo-ecs-des -p kairo-ecs-abm --all-features
cargo clippy --locked --offline -j 4 -p kairo-ecs-des -p kairo-ecs-abm \
    --all-targets --all-features -- -D warnings
RUSTDOCFLAGS="-D warnings" cargo doc --locked --offline -j 4 \
    -p kairo-ecs-des --all-features --no-deps
```

## S17 overdue boundary arrivals — 27 November 2026

`BoundaryChannel::collect_arrivals` returns due transfers by scheduled
arrival tick and preserves departure insertion order at a tie. The model
schedules receiver updates at the current coordinated tick. Each envelope
retains its scheduled arrival tick.
[Boundary scheduling contract](../../../docs/design/boundary-channels.md#6-coordinated-boundary-wakeups)

Four transfers depart at tick 2 and are due at ticks 4, 3, 3 and 7. The model
starts servicing the channel after ABM reaches tick 5. A native DES wakeup
at tick 5 collects the three due transfers. The ABM runner receives both
tick-3 transfers in departure order, then the tick-4 transfer. All three
receiver updates run at tick 5. The tick-7 transfer stays queued.
[Executable DES and ABM case](../../../crates/kairo-ecs-abm/tests/abm_behavior_update_v1.rs)

Before the fix, the focused test exited `101` because the tick-4
transfer reached the receiver first. Independent review accepted
`9d4fce2359de9c8045b180efec2a6d250df20a0c` after rerunning 14 tests
across ABM behavior, boundary transit and entity conservation. All passed.

The workspace-root commands below exited `0` on macOS ARM64 with Rust and
Cargo 1.99.1. The DES and ABM suite passed 125 tests.

```sh
cargo test --locked --offline -j 4 -p kairo-ecs-des -p kairo-ecs-abm --all-features
cargo clippy --locked --offline -j 4 -p kairo-ecs-des -p kairo-ecs-abm \
    --all-targets --all-features -- -D warnings
RUSTDOCFLAGS="-D warnings" cargo doc --locked --offline -j 4 \
    -p kairo-ecs-des --all-features --no-deps
```

## S17 boundary wakeups — 26 November 2026

`BoundaryChannel::next_event_time` previews the earliest arrival or expiry
so a model can schedule boundary work alongside ABM updates. Expiry is due
on the first tick after the inclusive deadline. Expiry batches return
operation IDs in ascending order.
[ADR and compatibility decision](../../../docs/adr/0013-scheduled-movement-and-committed-usage.md#boundary-wakeups-in-coordinated-models)

Three transfers depart at tick 2 with a five-tick delay. One expires at
tick 5, before an ABM update at tick 6. A second expires at tick 7 before
arrival processing. The surviving transfer arrives on its deadline at tick
7. The receiver runs its native ABM behavior at that tick. The model then
acknowledges the transfer and releases the staged lease. The channel has no
further due work after acknowledgement. The boundary test also checks
cancellation, expiry batch order and a deadline at the maximum tick.
[DES boundary case](../../../crates/kairo-ecs-des/tests/boundary_channel_transit_delay.rs) ·
[Native receiver case](../../../crates/kairo-ecs-abm/tests/abm_behavior_update_v1.rs)

The baseline fixture build exited `101` with `E0599` for the missing method.
Review found that a departure retry after the deadline left an expired
transfer's arrival in the queue. The regression failed with one of two
channel slots available after expiry. The fix removes the queued arrival,
returns the slot and keeps the transfer expired. The API docs now specify
that models handle overdue work at the current coordinated tick.

Independent review accepted `f1ed5137faa51d5c4a11c2276051eed10639b858`
after rerunning the 13 tests in the ABM behavior, boundary transit and
entity conservation executables. All three exited `0`.

The workspace-root commands below exited `0` on macOS ARM64 with Rust and
Cargo 1.99.1. The DES and ABM suite passed 124 tests.

```sh
cargo test --locked --offline -j 4 -p kairo-ecs-des -p kairo-ecs-abm --all-features
cargo clippy --locked --offline -j 4 -p kairo-ecs-des -p kairo-ecs-abm \
    --all-targets --all-features -- -D warnings
RUSTDOCFLAGS="-D warnings" cargo doc --locked --offline -j 4 \
    -p kairo-ecs-des --all-features --no-deps
```

## S17 occupancy at a model observation tick — 26 November 2026

`committed_usage_with_schedulers` uses a reached observation end across the
staged allocator and the model queues. Every participating queue must have
drained live work through the endpoint. A successful export seals allocation
at that tick and keeps the clocks at their actual dispatch ticks.
[ADR and compatibility decision](../../../docs/adr/0013-scheduled-movement-and-committed-usage.md#committed-usage-at-a-model-observation-tick)

The porter lease starts at tick 2. The fixture rejects an export before the
model reaches tick 6 and again while a model event is due at tick 6. After
cancellation of that event, the allocator is still at tick 2 and the DES
clock establishes the endpoint. The export returns four occupied unit-ticks
and leaves the lease's release absent. The seal rejects a new close at tick 6.
An export through tick 10 is rejected while the arrival is due. The arrival
still dispatches and releases the lease at tick 10. Reading the tick-6 window
again returns the same rows and total.
[Executable movement case](../../../crates/kairo-ecs-abm/tests/movement_allocation.rs)

The baseline build exited `101` with `E0599` for the missing method.
Independent review of `277f7c459c9c1cc25197eb110afb252ddf6c346c` reran
15 movement, standalone occupancy and optimistic occupancy tests on the same
pinned binaries. All passed. The review accepted the seal behavior and
compatibility of the existing export paths.

The workspace-root commands below exited `0` on macOS ARM64 with Rust and
Cargo 1.99.1. The DES and ABM suite passed 121 tests. The task-local toolchain
reported optional debug-info stripping warnings from `rust-objcopy`. The
emitted test executables ran successfully.

```sh
cargo test --locked --offline -j 4 -p kairo-ecs-des -p kairo-ecs-abm --all-features
cargo clippy --locked --offline -j 4 -p kairo-ecs-des -p kairo-ecs-abm \
    --all-targets --all-features -- -D warnings
RUSTDOCFLAGS="-D warnings" cargo doc --locked --offline -j 4 \
    -p kairo-ecs-des --all-features --no-deps
```

## S17 separate DES and ABM queues — 26 November 2026

The experimental `StagedResourceRuntime::peek_with_schedulers` selects the
earliest live event through an inclusive tick across the allocator and an
ordered slice of model schedulers. Equal ticks favour allocation, then model
slice order. The returned model queue index identifies the dispatcher.
[ADR and compatibility decision](../../../docs/adr/0013-scheduled-movement-and-committed-usage.md#preview-across-multiple-model-queues)

The case starts with a tick-4 event in each queue. The DES and ABM events
have the same local ID and different priorities. Allocation takes the first
turn, then `DESContext` dispatches the completion. The model uses that tick
to schedule an ABM follow-up. `BehaviorSimulation` with seed 7 dispatches the
original update. The model reacts by releasing the lease before the follow-up
at the same tick. The DES and allocation events at tick 6 stay scheduled.
A negative case leaves the idle DES clock at tick 8 and offers an ABM event
at tick 7. The preview rejects that event and leaves it pending.
[Executable native cases](../../../crates/kairo-ecs-abm/tests/abm_behavior_update_v1.rs)

The baseline fixture build exited `101` with `E0432` and `E0599` for the
missing selection type and method. Independent scheduler and API review of
`5b347a17e3135ee326ba96559d1bd166c9c83214` reran 14 tests across the behavior,
movement and allocator conservation executables. All exited `0`. The
review accepted the source and the compatibility of single-queue dispatch.

The workspace-root commands below exited `0` on macOS ARM64 with Rust and
Cargo 1.99.1. The DES and ABM suite passed 120 tests.

```sh
cargo test --locked --offline -j 4 -p kairo-ecs-des -p kairo-ecs-abm --all-features
cargo clippy --locked --offline -j 4 -p kairo-ecs-des -p kairo-ecs-abm \
    --all-targets --all-features -- -D warnings
RUSTDOCFLAGS="-D warnings" cargo doc --locked --offline -j 4 \
    -p kairo-ecs-des --all-features --no-deps
```

## S17 native behavior dispatch — 26 November 2026

`StagedResourceRuntime::peek_with_scheduler` applies the coordinated
ordering through an inclusive tick. It leaves live events queued, so
`BehaviorSimulation::run_for(1)` can dispatch its own event and invoke the
agent's behavior. The preview and the direct step use the same ordering and
checks against both clocks.
[ADR and compatibility decision](../../../docs/adr/0013-scheduled-movement-and-committed-usage.md#preview-for-a-model-owned-dispatcher)

The fixture uses seed 7. It skips a cancelled model event at tick 1 and
selects allocation first at the tick-4 tie. It then previews the original
ABM event at tick 4 even with the allocator's tick-6 request in range.
The selected event remains pending and the model scheduler's counters and
clock match the values from before preview. The ABM runner invokes the
behavior once. The model reacts to the resulting `BehaviorUpdate` by closing
the lease at tick 4. Capacity returns to one, and the tick-6 request stays
scheduled.
[Executable behavior fixture](../../../crates/kairo-ecs-abm/tests/abm_behavior_update_v1.rs)

The baseline build exited `101` with `E0432` and `E0599` for the missing
preview type and method. Independent scheduler and API review of
`f720d4a7f1ae2b68049ab2a5dba022fafbed75ad` reran 12 tests across the ABM behavior,
movement and DES conservation executables. All three exited `0`. The reviewer
accepted the code and confirmed that the model owns the lease-close reaction.

The workspace-root commands below exited `0` on macOS ARM64 with Rust and
Cargo 1.99.1. The DES and ABM suite passed 118 tests.

```sh
cargo test --locked --offline -j 4 -p kairo-ecs-des -p kairo-ecs-abm --all-features
cargo clippy --locked --offline -j 4 -p kairo-ecs-des -p kairo-ecs-abm \
    --all-targets --all-features -- -D warnings
RUSTDOCFLAGS="-D warnings" cargo doc --locked --offline -j 4 \
    -p kairo-ecs-des --all-features --no-deps
```

## S17 coordinated allocator and model dispatch — 26 November 2026

The experimental `StagedResourceRuntime::step_with_scheduler` dispatches one
live event through an inclusive tick across the staged DES allocator and
the ABM model scheduler. Allocation wins equal-tick ties. The model handles
the returned dispatch before taking the next step. The step rejects eligible
backdated work before dispatch in either queue.
[ADR and compatibility decision](../../../docs/adr/0013-scheduled-movement-and-committed-usage.md#coordinating-allocator-and-model-dispatch)

The movement oracle starts the journey on admission at tick 2. It observes
allocator requests at ticks 9 and 10, the arrival at tick 10, the lease close
at tick 10, then a lower-priority model event from that tick. The first queued
request receives the lease. The request at tick 11 stays scheduled even when
the step can dispatch through tick 11. The occupancy window still records
eight occupied unit ticks. The allocator oracle checks both directions of
clock skew and verifies that the rejected event stays pending.
[Movement case](../../../crates/kairo-ecs-abm/tests/movement_allocation.rs) ·
[Allocator case](../../../crates/kairo-ecs-des/tests/maturity_resource_conservation.rs)

The regression build on the baseline exited `101` with `E0599` for the missing
step. Independent scheduler and API review of
`cad001c7888b5195fdfcf3470f4fe9fe96bbadde` reran the seven movement tests and
both allocator tests. The regression correction in
`faf81f6e01f431e06d56feca66fd7c5c884d7802` lets both queues compete for the
last dispatch and gives the lower-priority model event an earlier insertion
time. ADR 0013 names the affected Rust crate.

The following commands exited `0` from the workspace root on macOS ARM64
with Rust and Cargo 1.99.1. The DES and ABM suite passed 117 tests.

```sh
cargo test --locked --offline -j 4 -p kairo-ecs-des -p kairo-ecs-abm --all-features
cargo clippy --locked --offline -j 4 -p kairo-ecs-des -p kairo-ecs-abm \
    --all-targets --all-features -- -D warnings
RUSTDOCFLAGS="-D warnings" cargo doc --locked --offline -j 4 \
    -p kairo-ecs-des --all-features --no-deps
```

## S17 bounded allocator dispatch — 26 November 2026

The experimental `StagedResourceRuntime::run_until_or_for` dispatches live
actions through an inclusive tick and returns their count within the supplied
budget. A partially drained tick can be resumed in scheduler order. The model
can schedule additional actions at the limit tick under the usual scheduling
and usage rules.
[ADR and compatibility decision](../../../docs/adr/0013-scheduled-movement-and-committed-usage.md#bounded-allocator-dispatch)

The capacity-one allocator test checks zero budget, a split same-tick pair,
a cancelled close before a future request, stale lease rejection and FIFO
promotion. Its ticks exceed 64 bits. In the movement test, an arrival at tick
10 closes the journey's lease at that tick. The waiter from tick 9 is admitted,
the request from tick 10 stays queued, and the request at tick 11 stays
scheduled. The journey's occupancy window records eight occupied unit ticks.
[Allocator case](../../../crates/kairo-ecs-des/tests/maturity_resource_conservation.rs) ·
[Movement case](../../../crates/kairo-ecs-abm/tests/movement_allocation.rs)

The baseline test build exited `101` with `E0599` for the missing allocator
method. Independent API and conformance review of
`717b4751069f84f9334bb0fd19dedec2cdaa37d1` reran both cases. The review asked
for the Rustdoc to make same-tick scheduling after a drain explicit. The
movement case already checks that the release can be added at the drained
tick. The correction in `6c7699cd42b5d1797d8cb8f256f3fe80d7deea51` explains
that boundary and what happens when a dispatch returns an error.
The reviewer checked the corrected Rustdoc and accepted the change.

From the workspace root, Rust and Cargo 1.99.1 on macOS ARM64 ran the
following commands with exit `0`. The scoped suite passed 116 tests.

```sh
cargo test --locked -j 4 -p kairo-ecs-des -p kairo-ecs-abm --all-features
cargo clippy --locked --offline -j 4 -p kairo-ecs-des -p kairo-ecs-abm \
    --all-targets --all-features -- -D warnings
RUSTDOCFLAGS="-D warnings" cargo doc --locked --offline -j 4 \
    -p kairo-ecs-des --all-features --no-deps
```

## S15 staged allocator replay — 26 November 2026

The experimental debugger example drives the real `StagedResourceRuntime`
through `ReplaySession`. Each debugger wakeup dispatches one live allocator
action at its scheduled tick. Cloning the model restores the versioned
allocator checkpoint with fresh handle ownership. The model uses entity IDs
to bind handles to the restored allocator.
[Runnable Rust example](../../../crates/kairo-ecs-debug/examples/staged_allocator_replay.rs)

Two requests at tick 2 queue behind a two-unit lease. The normal path releases
that lease at tick 8 and admits both requests in order. Rewinding between the
tick-2 dispatches restores the exact allocator checkpoint. Replaying the
suffix reproduces the debugger dispatches and allocator checkpoint bytes.
The fork withdraws the head request at tick 4, admits the waiting tail, and
replays its edited timeline. The parent's allocator checkpoint is identical
before the fork and after both branch passes. Its queue then follows the
original tick-8 path.

Independent native replay review covered `763f039c4a5c9d3335f27207086ef8e9f1650472`.
It found that the original foreign-lease test could fail because a release
was already scheduled and that the edited branch ran only forward.
The corrected source `f5993fec162628997c78428e0359bd11bed118d4` tests an
earlier close with the foreign request handle and rewinds the edited fork.
The reviewer reran the corrected example and its two tests and accepted
both fixes.

From the workspace root, Rust and Cargo 1.99.1 on macOS ARM64 ran the
following commands with exit `0`. The test suite passed 83 cases.

```sh
cargo test --locked --offline -j 4 -p kairo-ecs-debug -p kairo-ecs-des \
    --features kairo-ecs-des/checkpoint-json
cargo run --locked --offline -j 4 -p kairo-ecs-debug --example staged_allocator_replay
cargo clippy --locked --offline -j 4 -p kairo-ecs-debug -p kairo-ecs-des \
    --all-targets --features kairo-ecs-des/checkpoint-json -- -D warnings
```

The executable reported both checks.

```text
Staged allocator rewind and replay passed.
Staged allocator fork isolation passed.
```

The example source SHA-256 is
`9ad48eb372963e19aa8b57276eb5271a15db2f64ac93741b560374efd52e5d49`.

## Bounded scientific and native qualification

Reused the exact numerical and native references for S01–S10, including the
receiving Paignia game controls, independent sensitivity and hazard results,
ONNX CPU and the installed Rust queue. Current docs and release evidence refer
to the same capability register. [Scientific register](../../scientific-completion.md) ·
[Generated capability register](../../capabilities.md)

The macOS ARM64 test run at `c5959a9ce92dbbc8991ce4f54480b281099a8e34`
passed 80 scoped Rust cases for Metal DES, conservative PDES, debugger,
TCP/Tonic, and DES/ABM resources. PyArrow 26.0.1 independently checked the
single retained dispatch from a rewound Rust session. S13 and S14 reuse the
named external FMU, native file and service-queue restart results.
[Commands, inputs, toolchain and output hashes](evidence/native-qualification-20261125.json) ·
[Raw Arrow stream](evidence/s15-retained-dispatches.arrow)

## Summary

Close every stated scientific/advanced method with a correct implementation and independent evidence, preserving explicit unsupported boundaries until qualification.

## Files changed

The debugger gained opt-in retained dispatch export through the existing Arrow
IPC writer. This track's plan, test matrix and evidence record bind the
supported numerical and native scopes to the corresponding source and run.

## Contracts consumed

AGENTS.md, existing core/FFI/conformance/versioning contracts, the approved [programme](../../frontier-programme-20261107.md), Tracks 01, 12, 21, 65, 66.

## Contracts changed

The programme establishes immediate Rust-only support; this track qualifies its own specific outcomes. No release/publication or downstream-pin acceptance follows from track registration.

## Tests added

The debugger CLI exercises eviction followed by rewind and rejects blank run
identities. The captured Arrow stream has an independent reader oracle. The
[test matrix](test-matrix.md) links the remaining executed and historical checks.

## Known risks

Method fixes change saved results. Preserve legacy algorithm identity for interpretation while retiring unsupported claims; use independent oracles instead of reproducing the implementation in tests.

## Follow-up issues

Qualify affected consumer versions against the versioned replay and method
contracts. Keep the wider device, distributed, FMI, storage, browser and hybrid
cases with the named owners and explicit scopes in the [plan](plan.md).

## Integration notes

Integration chat `01a1fd18-51c7-7963-a3cc-d262d54582ba` owns this slice in
`/Users/doughnut/.codex/worktrees/kairos-scientific-evidence-closeout/kairos` on `codex/scientific-evidence-closeout-20261125`. The changes cover the debugger export,
scientific evidence and shared claim guard. The owned native run is complete.
Hosted integration checks bind the final tree to the reviewed source.

## Phase closeout evidence

The independent `$conductor-review` matched the source and fixture hashes,
logs, platform and Arrow bytes. The accepted fixes narrow the wording to
the tested protocol and movement cases and count the nested TCP peer once.
The tested runtime commit SHA is `c5959a9ce92dbbc8991ce4f54480b281099a8e34`.
The published commit SHA is `9b6921782e8c7fc9a82a7e3f1a6c0dd540c2ca60` on the pushed ref `origin/main`.
Its tree matches the tested PR tree.
`scripts/validate_conductor_git_closeout.ps1 -RequireCleanWorkingTree`
passed against the integrated source. That review left Phase 0 open for the
caller and version map and oracle identities. The later
[inventory and replay packet](#api-inventory-and-downstream-replay--27-november-2026)
records the local completion evidence. The wider native cases and CareOps
provider migration remain separate work.
[Implementation and checks](https://github.com/edithatogo/kairos/pull/461/checks)

