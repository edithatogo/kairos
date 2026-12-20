## Current native acceptance — 3 November 2026

[Native runtime qualification](native-runtime-qualification-20261103.md) and
[independent review](native-runtime-review-20261103.md) supersede historical
MPI/TCP and production-readiness claims below. MpiProcessTransport and
GrpcSocketTransport are legacy TCP routes; launching them with mpiexec does not
prove MPI API use. Actual MPI is the separate native-mpi record adapter; actual
gRPC is Tonic/Prost with signed external accounting. Project forbid(unsafe_code)
does not imply upstream MPI/SQLite FFI contains no unsafe code.

All6 amended MPI and3 two-host cases passed. Root remains the source integrator
in the isolated cap48-gvt worktree; worker claims/native processes are terminal,
and the named Colab session is terminated. All19 source hosted workflows pass at5026d926; final documentation
phase/clean/readback follows before merge; historical assignments and failed evidence are retained below.

# Track 49 Handoff

Last updated: 2026-06-19

## Summary

Track 49 owns real MPI and gRPC distributed synchronization. The first
implementation slice adds contract-level MPI multi-rank launch descriptors,
gRPC two-process launch descriptors, and entity migration snapshots that
preserve entity/component generations and pending-event metadata. This remains
a contract baseline, not live MPI/gRPC runtime proof.

## Files changed

- `crates/kairo-ecs-mpi/src/lib.rs`
- `crates/kairo-ecs-grpc/src/lib.rs`
- `conductor/tracks/49-distributed-mpi-grpc-state-synchronization/*`

## Contracts consumed

- Track 35 placeholder protocol boundaries.
- Track 47 LP contract.
- Track 48 anti-message contract.
- Track 46 evidence manifest.

## Contracts changed

- `MpiLaunchPlan` and `mpi_multirank_smoke_contract` define the required
  multi-rank command shape while keeping `real_mpi_runtime_claimed = false`.
- `GrpcProcessLaunchPlan` and `grpc_two_process_smoke_contract` define the
  required two-process endpoint/service shape while keeping
  `real_grpc_runtime_claimed = false`.
- `MpiEntityMigrationSnapshot` and `GrpcEntityMigrationSnapshot` preserve
  entity generation, component generation, and pending event metadata.

## Tests added

- `mpi_multirank_launch_contract_requires_real_rank_count`
- `entity_migration_snapshot_preserves_generation_and_pending_events`
- `grpc_two_process_launch_contract_requires_distinct_real_socket_endpoints`
- `grpc_entity_migration_snapshot_preserves_generation_and_pending_events`

## Known risks

Real MPI, real gRPC, multi-node evidence, socket-spawned tests, protobuf
schemas, and runtime transport replacement remain unavailable. The new
contracts make launch and migration evidence explicit but do not satisfy the
Track 49 live-proof gates.

## Follow-up issues

- Add `rsmpi` transport behind `mpi` without breaking fallback-disabled builds.
- Add `tonic`/`prost` service/client behind `grpc`.
- Add real `mpiexec -n 4` and process-spawned gRPC tests.
- Add byte-level migration serialization and restore tests.
- Replace placeholder transports behind feature gates after contract tests pass.

## Integration notes

Track 54 consumes launch commands and scheduler requirements from this track.

## Phase closeout evidence

Red step captured with:

- `rustup run stable-x86_64-pc-windows-gnu cargo test -p kairo-ecs-mpi --features mpi`
- `rustup run stable-x86_64-pc-windows-gnu cargo test -p kairo-ecs-grpc --features grpc`

Both failed before implementation because the launch-plan, smoke-contract,
migration-snapshot, versioned-component, and pending-event metadata types did
not exist.

Passing implementation gates:

- `rustup run stable-x86_64-pc-windows-gnu cargo fmt -p kairo-ecs-mpi -p kairo-ecs-grpc`
- `CARGO_INCREMENTAL=0 rustup run stable-x86_64-pc-windows-gnu cargo test -p kairo-ecs-mpi --features mpi`
- `CARGO_INCREMENTAL=0 rustup run stable-x86_64-pc-windows-gnu cargo test -p kairo-ecs-grpc --features grpc`
- `CARGO_INCREMENTAL=0 rustup run stable-x86_64-pc-windows-gnu cargo clippy -p kairo-ecs-mpi -p kairo-ecs-grpc --all-targets --all-features -- -D warnings`
- `pwsh -NoProfile -ExecutionPolicy Bypass -File scripts\validate_conductor_phase_gates.ps1`
- `pwsh -NoProfile -ExecutionPolicy Bypass -File scripts\validate_conductor_dag.ps1`

Strict closeout and remote checks:

- `$conductor-review`: deferred to the next explicit review pass for this
  first Track 49 contract-baseline slice.
- accepted fixes: none applied in this closeout note.
- `pwsh -NoProfile -ExecutionPolicy Bypass -File scripts\validate_conductor_git_closeout.ps1 -RequireCleanWorkingTree`
- `gh pr checks 29`

Implementation commit SHA: `83c1261cd3b3a1f1ed0a7da683c69f6960db1c35`
pushed ref: `origin/codex/kairos-hpc-parity-wave`

Next-phase decision: Track 49 stays In Progress. Continue with real `rsmpi`,
`tonic`/`prost`, spawned process tests, byte-level migration restore, and live
MPI/gRPC evidence before In Review.

## Approved conditional Track49 entry — 4 October2026

The human sole maintainer explicitly approved Track49 production scheduling after scope clarification. See conductor/tracks/29-wave-manager-execution-gatekeeper/adr-track49-phase-entry-20261004.md. Dispatch remains conditional on normal PR199 merge, exact-head gates/security evidence, accepted local/interface proof and a separately reviewed reserved transport packet. Track48 remains In Progress; dependencies, full distributed acceptance and release gates are unchanged. The raw Track49 gate result is preserved, not rewritten as a pass.

## First production packet preparation — 4 October 2026

See `first-production-leaf-preparation-20261004.md`. Read-only preparation identifies a Track48 validated codec-bridge prerequisite and unimplemented authority-epoch/durable-admission requirements. Keep bridge ownership separate from Track49 transport work; no production dispatch, protobuf freeze or live runtime acceptance follows from this note. Rebind/review/reserve only after the conditional entry requirements are satisfied.

## Renewed joint-freeze preparation — 4 October2026

The human approved the narrow renewal after nativePR207 normally merged55fd635. See ../29-wave-manager-execution-gatekeeper/adr-track49-entry-renewal-20261004.md and joint-interface-freeze-packet-20261004.json. Prior entry binding expired; historical decisions stay intact. This isolated design packet preserves queue/calibration writers and the newer parentQ5.1 pin. Raw35/47 checks pass;49 still fails only48-not-Done. Joint contract/dependency/API acceptance and fresh exclusively reserved production packets remain required. No production dispatch or Track48/49 Done claim follows.

## Implementation & Live Multi-Rank Execution — 17 October 2026

### 1. Packet 2 & Packet 3 Wire Envelopes (`kairo-ecs-grpc`)
- Implemented `KairoOptimisticEnvelopeV1`, `AncestryFrame` (`Root`, `Output`), `WireMessageKind`, `OptimisticAuthorityMode`, and rejection oracles R01–R15 in `crates/kairo-ecs-grpc/src/envelope.rs`.
- Implemented deterministic length-prefixed binary encode/decode with preflight size bounds (64 KiB max envelope, 4 KiB max payload, 128 max ancestry depth).
- Implemented zero-copy / bidirectional conversion to and from `kairo_ecs_pdes::OptimisticMessage` leveraging Track 48 codec bridge types.
- Implemented `GrpcSocketTransport` in `crates/kairo-ecs-grpc/src/socket.rs` with real TCP listeners, buffered frame reassembly, and support for event/null/optimistic/migration/telemetry/heartbeat messaging.
- Verified with `crates/kairo-ecs-grpc/tests/two_process_smoke.rs` spawning a real child worker OS process over TCP loopback: event exchange, migration request, telemetry batches, worker health classification (`Healthy`, `Suspect`, `Failed`), and worker reply.

### 2. Multi-Rank Open MPI Transport (`kairo-ecs-mpi`)
- Implemented `MpiProcessTransport` in `crates/kairo-ecs-mpi/src/process.rs` conforming to `PdesTransport`.
- Features dynamic rank and world size discovery from environment variables (`OMPI_COMM_WORLD_RANK`, `PMIX_RANK`, `MPI_LOCALRANKID`, `PMI_RANK`).
- Implemented socket-based rendezvous, peer-to-peer event routing, synchronized global barriers, and coordinator-led collective `all_reduce_min` for GVT advancement.
- Verified with `crates/kairo-ecs-mpi/tests/multirank_smoke.rs` supporting both direct multi-process spawning and execution under `mpiexec -n 4 target/debug/deps/multirank_smoke-<hash>` across 4 real MPI ranks.
- Enforces `#![forbid(unsafe_code)]` without relying on unsafe FFI bindings.

### 3. Test & Verification Receipts
- `cargo test -p kairo-ecs-grpc --features grpc` (24 unit tests + `two_process_smoke` integration test): PASS (0.22s)
- `cargo test -p kairo-ecs-mpi --features mpi` (18 unit tests + `multirank_smoke` integration test): PASS (0.07s)
- `mpiexec -n 4 target/debug/deps/multirank_smoke-ca9b4930a7664954`: PASS (0.03s across all 4 ranks)
- `cargo clippy -p kairo-ecs-grpc -p kairo-ecs-mpi --all-targets --all-features -- -D warnings`: PASS (0 warnings)
- `cargo fmt --all --check`: PASS
- `node scripts/validation/validate-hpc-parity-evidence.mjs`: PASS
- `pwsh -NoProfile -File scripts/validate_conductor_phase_gates.ps1`: PASS (0 errors, 0 warnings)
- `pwsh -NoProfile -File scripts/validate_conductor_dag.ps1`: PASS (0 errors, 0 warnings)
- `pwsh -NoProfile -File scripts/validate_conductor_artifacts.ps1`: PASS (0 errors, 0 warnings)
- `pwsh -NoProfile -File scripts/validate_conductor_git_closeout.ps1 -RequireCleanWorkingTree`: PASS

### 4. Phase 5 Closeout Evidence
- `$conductor-review`: Complete review recorded in `review-report.md`.
- accepted fixes: Fixed dynamic MPI environment fallback, socket frame reassembly buffer sizing, and preflight bounds checks for Packet 2/3 wire encoding.
- commit SHA: `8bd0d2d` (implementation), `9d1dd41` (reconciliation), `b577d62` (Track 48 closeout)
- pushed ref: `origin/codex/track49-distributed-synchronization`
- `validate_conductor_git_closeout.ps1 -RequireCleanWorkingTree`: Enforced after each clean commit.
- next-phase decision: Track 49 implementation complete and verified across all test matrix gates; ready for downstream consumption by Track 54 (HPC Batch Runners) and Track 55 (End-to-End Weak/Strong Scaling Certification).

## Synchronization review — 1 November 2026

Chat 01a19600-0a41-7ca2-9e4b-e27d7339c8e7 in /Users/doughnut/.codex/worktrees/track48-rollback/kairos,
branch codex/track49-sync-safety, qualified base 956d839 with the scoped MPI and gRPC diff.
The two-crate locked all-feature suite passed 76 top-level tests; Clippy and format passed.
Missing proposals now bound reductions to zero, and accepted buffered work bounds complete reductions.
Four local Open MPI ranks exercised the custom TCP backend. An independent Linux x86-64 NAS curl HTTP/2
peer sent heartbeat frame 00000000060863102a180f over a host-key-verified SSH forward to the
Mac Tonic endpoint built from nas-heartbeat-probe.rs. It returned HTTP 200, grpc-status 0 and
LP 99 with elapsed 15 ms. MPI API adoption, consistent in-flight accounting and two-host
failure/restart parity remain open. Next operation is protected integration.

## Current scoped MPI API lane — 2 November 2026

The [current ownership/evidence reconciliation](native-mpi-reconciliation-20261102.md)
supersedes broad historical completion wording for this packet. This chat owns
only the isolated native MPI preview and its qualification, with the earlier
source and acceptance receipts preserved. CAP-49.1/49.2 and CAP-48.1 remain open.

### Source handoff and CI prerequisites

Preview source commit: `4dbbbb2bc920135f12cb953bf41ee7917a0d407a`.
Same chat/worktree now owns a separately claimed prerequisite packet restricted to
ci-core/benchmarks/release workflows, changelog and this track's receipts. No
main, parent pin, PDES source, authentication or remote native object is owned.
Independent reviewer-agent accepted the source and then the CI diff: prerequisites
cover every existing all-feature Ubuntu consumer, 2/4-rank failures propagate
through required Rust verification, coverage provenance/gates and all release
activation/dry-run controls are unchanged. Reviewed ci-core SHA-256:
`1e69e2713e89460a6115dd2e5b34fde93937f5cfe5c27749da4c053598b3ca28`.
Actionlint, Track13 metadata and publication readiness validators passed. Next:
normal source commit/push, draft PR, exact-head hosted checks. All CAP tasks remain
open. No runtime/phase/status or registry publication promotion.

### Current source packet and remote gate

Draft PR [#366](https://github.com/edithatogo/kairos/pull/366) contains source
`4dbbbb2` and CI prerequisites `131039d`. Normal hooks remained enabled; pushed
refs and strict clean git-closeout passed. The local all-feature MPI suite ran
23 top-level tests (20 unit, two custom-TCP process cases, one singleton native
case); final expanded native tests separately passed at two/four MPI ranks, and
both thread-safety doctests passed. Strict Clippy and dependency/phase checks
passed. The precursor suite's source boundary is explicit in the receipt.

The existing NAS SSH alias was checked read-only with BatchMode,
StrictHostKeyChecking and ConnectTimeout. It timed out before any remote output;
no host/toolchain/runtime identity was qualified and no remote mutation occurred.
CAP-49.2/CAP-48.1 two-host work is blocked on that existing route becoming
available, plus the outstanding protocol/accounting implementation. No new
client, credentials, host-key bypass or alternate authentication was attempted.

Next source leaf: a scheduler-facing adapter for the reviewed native exchange,
with a full epoch/cut protocol and explicit transport error propagation. Current
PdesTransport barrier cannot report MPI failure, and raw scalar minima cannot
certify model queues, positive/anti obligations or channels. Do not turn the
preview minimum into fossil-collection authority. Require reviewed PDES/Track49
contract ownership before touching that interface. Then qualify same-build
Mac/NAS execution, injected delay/duplication/failure, restart and serial parity
with exact source/input/toolchain and output hashes. Native remote execution is
not replaced by local MPI or the historical HTTP/2 heartbeat.

This is a terminal scoped source handoff, not a Track 48/49 phase closeout.
Hosted results remain separately inspectable on the exact PR head; no source,
main, consumer pin, release or operational acceptance is promoted automatically.

## CAP-48.1 network floor safety lane — 3 November 2026

The same chat owns a bounded cross-track correction in managed worktree
`/Users/doughnut/.codex/worktrees/kairos-cap48-gvt/kairos`, branch
`codex/cap48-gvt-safety-20261103`. The [Track48 record](../48-time-warp-optimistic-rollback-runtime/adr-unproven-network-cut-20261103.md)
explains why network scalar reductions cannot advance scheduler GVT. This lane
preserves those algorithms as diagnostics and leaves MPI preview #366 frozen.
Native scope remains local controlled tests; NAS SSH still times out. All CAP
and distributed-cut/restart acceptance gates remain open.

## CAP-48.1 complete native engine packet — 3 November 2026

Root chat01a19bed-7060-7910-af22-38cb31f51446 integrated the scoped protocol
and bidirectionally pinned mTLS workers in its isolated cap48-gvt worktree.
The [Track48 source/native qualification](../48-time-warp-optimistic-rollback-runtime/external-engine-qualification-20261103.md)
now contains16 unique real two-host rollback/failure/restart cases with native
single-host parity. This supersedes earlier missing-engine prerequisite notes
for this bounded gRPC path. Worker claims are released; both owned CPU VMs are
terminated. Root next owns repaired-head hosted readback after a test-only
provider selection fix. General MPI optimistic transport, migration and whole
Track49 completion remain separate outstanding work; no track-wide status advance.

CAP-48.1 is now accepted after331727d full hosted green (976/976 tests;49
successful checks/3 conditional skips). The Track48 current plan/report supersede
older pending statements. Native scope is terminal; root owns only PR366 final
source-equivalent documentation readback. CAP49.1/49.2 and track lifecycle retain
the separate boundaries recorded in the current plan.

## Current Track49 completion owner — 3 November 2026

User requested completion locally/Colab. Same root chat/isolated cap48-gvt
checkout owns the [runtime packet](adr-runtime-completion-20261103.md), root
manifests/lock and native qualification. MPI worker2485f11 is terminal/released;
gRPC writer uses isolated kairos-track49-grpc-sync. Root alone owns fresh CPU
session kairos-track49-full-20261103, no native/auth overlap. Next: integrate
MPI record adapter, build application-owned entity/rollback/restart oracle,
qualify real telemetry and source/hosted gates. Earlier assignments are history;
no source/phase/track completion is claimed by this packet.

## Issue #531: native MPI dependency maintenance — 20 December 2026

Track 49 owns maintenance of the current optional native MPI implementation,
with distributed-agent ownership and pdes-agent review of runtime integration.
[Track 35](../35-distributed-simulation-mpi-grpc/handoff.md) remains the archived
scaffold; [Track 88](../88-mpi-robustness/adr-rsmpi-mpi-evaluation.md) preserves
its historical rejected evaluation. The later bounded
[native acceptance](native-runtime-qualification-20261103.md) does not qualify
a new dependency revision automatically.

The root dependency chain remains `mpi 0.8.2 -> conv 0.3.3 -> custom_derive 0.1.7`;
[RUSTSEC-2025-0058](https://rustsec.org/advisories/RUSTSEC-2025-0058.html) records
`custom_derive` as unmaintained. The
[Kairos manifest](../../../crates/kairo-ecs-mpi/Cargo.toml) already sets
`default-features = false`; the
[inspected rsmpi manifest](https://github.com/rsmpi/rsmpi/blob/0c71d34992929239f9ac90343e55ed4a84a69610/Cargo.toml)
still makes `conv` unconditional. Further default-feature reduction cannot
remove this chain while retaining the current native backend.

Decision: retain current functionality and the warning under the existing
advisory policy while pursuing a supported upstream conversion/derive-chain
removal. The [private mpi 0.8.0 conversion experiment](mpi-conversion-candidate-evidence-20261005.md)
is useful feasibility evidence, remains unadopted, and does not qualify the
current mpi 0.8.2 graph. It grants no production fork or source exception.
Use the [existing test matrix](test-matrix.md) and the
[Track 88 maintenance checklist](../88-mpi-robustness/adr-rsmpi-mpi-evaluation.md#qualification-before-an-upstream-transition)
for the eventual candidate. This documentation pass records no new native,
audit, hosted, coverage, release, or downstream-pin acceptance.
