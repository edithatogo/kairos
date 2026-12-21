# ADR: Evaluation and Rejection of `rsmpi` Native MPI Dependency

**Status:** Decided — **REJECT (NO-GO)**  
**Date:** 2026-10-25  
**Track:** 88-mpi-robustness  
**Deciders:** `distributed-agent`, Principal Architecture Reviewer  

---

## Context

Track 88 was chartered as a conditional evaluation track to determine whether Kairos's distributed PDES message transport should adopt `rsmpi` (`mpi = "0.8.2"` crate) to interface with native Message Passing Interface (MPI) runtimes on HPC supercomputers.

The repository's [dependency-value-policy.md](../../dependency-value-policy.md) requires:
1. An active accepted production consumer.
2. Demonstrated robustness or maintainability gain with no unacceptable regression.
3. Strict enforcement of Stop Criteria defined in [spec.md](./spec.md).

## Decision

We **REJECT** the adoption of `rsmpi` / `mpi` and retain the native pure-Rust `#![forbid(unsafe_code)]` architecture:
1. `crates/kairo-ecs-mpi` remains a pure-Rust multi-rank contract emulator.
2. `crates/kairo-ecs-grpc` (`TonicTransport`) remains the production distributed multi-node transport, providing HTTP/2 multiplexing, Jefferson Time Warp rollback support, and GVT consensus.

## Rationale

1. **Stop Criterion Triggered:** Track 88 [spec.md](./spec.md) defines an explicit stop condition:
   *"Stop criterion: No installation for socket-only tests or absent HPC consumer; no CPU/socket fixture promoted to MPI acceptance."*
   There is currently no active HPC supercomputing deployment or MPI consumer in Kairos or CareOps-Sim.
2. **Toolchain & CI Brittleness:** Native MPI requires platform-specific C runtimes (`libopenmpi-dev`, `mpich`, or MS-MPI). Adding `rsmpi` would break zero-dependency builds on developer workstations and standard CI runners (`ubuntu-latest`, `macos-15`, `windows-latest`).
3. **Safety & Concurrency Invariant Preservation:** `crates/kairo-ecs-mpi` maintains `#![forbid(unsafe_code)]`. `rsmpi` relies on raw C FFI pointers, increasing the risk of memory corruption and hard segmentation faults.
4. **Pure-Rust Distributed Infrastructure Already Mature:** The successful qualification of Tonic 0.14 (Track 83) and Tokio (Track 82) delivers high-throughput, cross-platform distributed discrete-event simulation with full protobuf typing and zero external C services.

## Requalification Triggers

This decision may only be revisited if:
1. An explicit supercomputing research project requires native InfiniBand / Slurm / OpenMPI collectives.
2. A dedicated isolated crate feature (e.g. `kairo-ecs-mpi-native`) is introduced without polluting the core cross-platform workspace.

## Issue #531 reconciliation — 20 December 2026

The 25 October decision above remains the historical **REJECT (NO-GO)** for
that evaluation. Its statements about the then-current emulator and absent
consumer are not a description of the later repository. Track 35 remains the
[archived scaffold](../35-distributed-simulation-mpi-grpc/handoff.md).
[Track 49](../49-distributed-mpi-grpc-state-synchronization/spec.md) owns the
current optional native MPI implementation and its
[bounded 3 November acceptance](../49-distributed-mpi-grpc-state-synchronization/native-runtime-qualification-20261103.md).
Current maintenance follows that ownership; this note does not retroactively
adopt Track 88 Phase 1 or change either track's historical status.

### Maintenance decision

[Issue #531](https://github.com/edithatogo/kairos/issues/531) includes
`custom_derive 0.1.7` through `conv 0.3.3` and `mpi 0.8.2`.
[RUSTSEC-2025-0058](https://rustsec.org/advisories/RUSTSEC-2025-0058.html) is an
unmaintained advisory with no patched version. Kairos already disables mpi's
default features in its [manifest](../../../crates/kairo-ecs-mpi/Cargo.toml),
and `conv` remains unconditional in the
[inspected upstream source](https://github.com/rsmpi/rsmpi/blob/0c71d34992929239f9ac90343e55ed4a84a69610/Cargo.toml).
Disabling native MPI would remove functionality, while changing unrelated mpi
features does not remove this mandatory dependency.

Prefer a maintained upstream rsmpi release that removes the conversion/derive
chain, with checked integer `TryFrom`/`TryInto` conversion assessed at the
upstream call sites. The advisory's general alternatives `strum` and
`macro-attr` are not drop-in substitutions for this transitive chain. Do not
add a root alias, unsupported fork, new direct conversion dependency, or
advisory ignore merely to clear the warning. The existing
[advisory/source policy](../../../deny.toml), including
`unmaintained = "workspace"` and `yanked = "deny"`, remains unchanged.

The [private mpi 0.8.0 experiment](../49-distributed-mpi-grpc-state-synchronization/mpi-conversion-candidate-evidence-20261005.md)
removed `conv` with a sealed integer helper while retaining 19 `value_as` call
sites. Its bounded macOS/OpenMPI two-/four-rank results are historical
feasibility evidence. They do not qualify mpi 0.8.2, every conversion path,
public-trait compatibility, or a supported source-delivery arrangement.
Standard conversion errors have different Debug formatting; unchanged `expect`
text alone does not establish identical panic behavior. The experiment remains
unadopted. Current native dependency maintenance stays with
[Track 49](../49-distributed-mpi-grpc-state-synchronization/handoff.md).

### Qualification before an upstream transition

These tasks remain unchecked for the eventual supported candidate; the
[Track 49 matrix](../49-distributed-mpi-grpc-state-synchronization/test-matrix.md)
remains the execution authority.

- [ ] Bind the supported release/revision, license, MSRV, native binding/provider
  requirements, complete resolved graph and feature selection. Resolve normally
  with Cargo and run actual audit/deny under unchanged policy; record package
  identities and RustSec database revision. Prove removal of the chain rather
  than ignoring its advisory or replacing the dependency with an unqualified fork.
- [ ] Review all affected count, length and dimension conversions, accepted and
  rejected integer boundaries, overflow, public traits and error/panic behavior.
  Preserve caller-owned MPI initialization/thread/finalization, the borrowed
  Universe and duplicated communicator, and the adapter's thread-safety contract.
  Retain rank/FIFO identity, exact bounded framing, collective rejection and a
  valid exchange after rejection; a scalar minimum grants no GVT authority.
- [ ] Requalify default-off, legacy `mpi`, `native-mpi`, `external-time-warp`,
  `external-fault-injection` and affected all-feature configurations. Run the
  actual emitted `native_mpi_smoke` executable under `mpiexec -n 2` and `-n 4`,
  with one test thread and the existing timeout. TCP/emulator tests launched by
  mpiexec do not establish native MPI API compatibility.
- [ ] Run the six native optimistic cases: two/four ranks, each with reference,
  pre-SQL-commit crash and post-SQL-commit crash. Preserve rollback, retirement,
  common-cut, complete-allocation rejoin and serial/model/RNG/pending-work parity.
  Rank loss still requires allocation termination/restart; no retry or reduced
  membership behavior is introduced by a dependency replacement.
- [ ] Requalify affected proven native platforms/providers and retain exact
  source/lock/features, compiler, host architecture, launcher, MPI runtime,
  generated bindings/libclang/linkage, binary and raw-output hashes. Historical
  macOS/OpenMPI evidence and the Linux CI lane are distinct; neither implies
  MPICH, MS-MPI, cross-host MPI, Slurm, GPU or scaling acceptance.
- [ ] Pass affected strict lint/docs and PDES/gRPC/Arrow interoperability checks,
  the full Rust milestone gates, the 90% core coverage floor and zero project
  coverage regression against the exact trusted base. Require independent
  review and normal protected integration. Existing release and consumer-pin
  gates remain separate; no qualification is claimed by this documentation pass.
