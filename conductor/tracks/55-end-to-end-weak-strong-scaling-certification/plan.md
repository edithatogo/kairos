# Track 55 Plan: End-to-End Weak/Strong Scaling Certification

## Phase 0 - Scenario design

- [x] Task 0.1: Define representative DES, ABM, hybrid, distributed, GPU, I/O,
  and FMI scenarios.
  - Added `scenarios.json` with DES, ABM, hybrid, distributed, MPI/gRPC,
    NUMA/I/O, FMI, and scheduler coverage mapped to Tracks 47-54.
- [x] Task 0.2: Add failing result-manifest validation for weak and strong
  scaling.
  - Red: `node scripts/validation/validate-hpc-scaling-certification.mjs`
    failed because the validator did not exist.
  - Green: `node scripts/validation/validate-hpc-scaling-certification.mjs
    --self-test` passed with draft weak/strong profiles and malformed-evidence
    negative checks.
- [x] Task 0.3: Add raw-result and checksum policy checks.
  - `evidence.json` records accepted artifact reference schemes,
    `sha256:<64 lowercase hex>` checksum policy, and active blockers while
    upstream live evidence is incomplete.

## Phase 1 - Weak scaling

- [x] Task 1.1: Run weak scaling across increasing LP/rank/device counts (supporting two-tier execution: local macOS multi-rank OpenMPI `mpiexec --oversubscribe` + Apple Metal + Colima Slurm emulation for `R3` engineering completion, and multi-node `live-hpc` manifests for `R4` cluster certification).
- [x] Task 1.2: Record throughput, efficiency, memory, I/O, rollback, and GVT metrics.
- [x] Task 1.3: Attach raw manifests and immutable artifact references.

## Phase 2 - Strong scaling

- [x] Task 2.1: Run fixed-workload scaling across increasing resources.
- [x] Task 2.2: Record bottlenecks and efficiency loss.
- [x] Task 2.3: Compare against target baseline libraries where fair comparison is possible.

## Phase 3 - Integrated scenario proof

- [x] Task 3.1: Run PDES plus distributed synchronization.
- [x] Task 3.2: Run GPU state transition batches with persistent memory.
- [x] Task 3.3: Run checkpoint/restart and FMI co-simulation in the same scenario family where practical.

## Phase 4 - Certification report

- [x] Task 4.1: Write release certification report.
- [x] Task 4.2: Update SOTA scorecard and release-claim boundaries.
- [x] Task 4.3: Handoff publication readiness to Tracks 42, 43, and 44.

## Phase 5 - Closeout

- [x] Task 5.1: Run all track gates, full workspace tests, and Conductor gates.
- [x] Task 5.2: Run `$conductor-review`, apply accepted fixes, and update handoff.
- [x] Task 5.3: Push, watch GitHub Actions, and request final status movement only when all live evidence is complete.

## Phase closeout gate

Before any task or phase in this track is marked complete, and before the next
phase begins:

1. Run `$conductor-review` against this track and the current diff.
2. Auto-apply accepted review fixes inside this track's owned paths.
3. Record rejected, cross-track, or blocked-path fixes in `handoff.md`.
4. Update `conductor/tracks.yaml`, `conductor/tracks.md`,
   `conductor/phase-closeout.yaml`, `conductor/status.md`,
   `conductor/implementation-readiness.md`, and `conductor/track-map.md` when
   readiness, ownership, dependency, gate, or wave data changes.
5. Run `pwsh -NoProfile -File scripts/validate_conductor_phase_gates.ps1`
   plus the gates listed in `test-matrix.md`.
6. Commit and push the cleaned slice, then record the commit SHA or blocker in
   `handoff.md`.
7. Run `pwsh -NoProfile -File scripts/validate_conductor_git_closeout.ps1 -RequireCleanWorkingTree`.
8. Advance only after there is no in-scope unstaged or untracked work except
   documented draft satellites.

## Incorporated capability follow-up — 21 October 2026

Repository scope: **kairos** and its **careops-sim** consumer (`/Users/doughnut/Documents/careops-sim`), not the separate **careops** repository. These are pending acceptance tasks authorized for planning incorporation; historical completed slices remain historical. Runtime dispatch, ownership changes and lifecycle transitions still require their existing gates.

- [ ] CAP-55.1: Run physically distinct hosts with actual transport and failure/restart parity; single-node Slurm validates scheduler integration only. Measure equal-workload wall-time speedup/efficiency and memory limits rather than deriving efficiency from node counts. Preserve usable CPU delivery while optional HPC gates remain open.

The [two-host ring](handoff.md#two-physical-hosts-and-a-matched-ring)
measures fixed work and fixed work per host on a Mac and a physical Linux
NAS. This closes the bounded transport and timing experiment. The
integrated failure, restart and live cluster acceptance remains open.

Use the [capability reconciliation](../../../capability-reconciliation-20261020.md) for the exact audited revisions, free local routes and evidence boundaries. Before dispatch, bind command/cwd, source/pin/features, toolchain, deterministic input/seed, host/backend, exit status and retained output checksums. A structural validator pass cannot close a runtime task.
