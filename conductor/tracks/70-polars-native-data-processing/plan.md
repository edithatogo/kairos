# Plan: Polars-native data processing and standard interchange

Phase 0, Phase 1, Phase 2, Phase 3, and Phase 4 are complete and verified across all criteria.

## Phase 0 — Baseline and dependency qualification

- [x] Task 0.1: Inventory every applicable Rust/binding/script data path and caller; record replace/retain/remove decisions, raw baselines and ownership handoffs from Tracks 04/62/63/66.
- [x] Task 0.2: Add failing independent interoperability, full-range tick, join/cardinality and ABI ownership tests before replacement; establish real baseline behaviours rather than trusting Done labels.
- [x] Task 0.3: Qualify and pin compatible Polars/Arrow versions, feature set, licence/advisory/MSRV and packaging constraints on the canonical toolchain; prove minimal-core/Wasm feature isolation and no duplicate full table representation.
- [x] Task 0.4: Review ADR, versioned schema/ABI compatibility assessment, fixture changes and red-team objections; capture approved contract and source/dependency hashes.
- [x] Task 0.5: Conductor — review and verify phase (workflow.md); apply accepted fixes, record rejected/cross-owner work, receipts, clean-tree check and explicit next-phase decision.

## Phase 1 — Native tables and real formats

- [x] Task 1.1: Add failing table/schema/extreme-tick/invalid-input and independent file-reader tests.
- [x] Task 1.2: Replace custom schemas/buffers/codecs with upstream tables and Parquet/Zstd/IPC writers; implement exact ID/tick mapping and manifest provenance.
- [x] Task 1.3: Replace applicable Rust tabular transforms with Polars expressions; remove obsolete encoders/readers and descriptor smoke paths; retain explicit reasons for exclusions.
- [x] Task 1.4: Conductor — review and verify phase (workflow.md); apply accepted fixes, record rejected/cross-owner work, receipts, clean-tree check and explicit next-phase decision.

## Phase 2 — FFI and polyglot consumers

- [x] Task 2.1: Add failing populated multi-batch/empty/null/lifetime/release tests and affected binding consumer fixtures.
- [x] Task 2.2: Implement owned Arrow C Data arrays/streams and native Python-to-Polars handoff; remove dummy capsules and Python-row reconstruction.
- [x] Task 2.3: Update C headers, public data API users, all affected native bindings and browser/minimal-build paths; document actual copies and unsupported targets explicitly.
- [x] Task 2.4: Conductor — review and verify phase (workflow.md); apply accepted fixes, record rejected/cross-owner work, receipts, clean-tree check and explicit next-phase decision.

## Phase 3 — Durable output and execution budgets

- [x] Task 3.1: Add failing interruption/disk-full/invalid-manifest/resume-watermark and memory/thread-budget tests.
- [x] Task 3.2: Implement bounded native output batches, manifest-last publication, explicit sort keys and checkpoint payload/control separation without changing scheduler semantics.
- [x] Task 3.3: Benchmark current small and large traces, high-cardinality joins and concurrent workloads; preserve existing regression gates and record memory/build/binary tradeoffs.
- [x] Task 3.4: Conductor — review and verify phase (workflow.md); apply accepted fixes, record rejected/cross-owner work, receipts, clean-tree check and explicit next-phase decision.

## Phase 4 — Deletion audit and CareOps handoff

- [x] Task 4.1: Run full Rust and relevant binding/independent-reader lanes; check exact replay and no hidden default-off or silently skipped implementation gates.
- [x] Task 4.2: Delete superseded processing/tests/docs claims, record maintained-code reduction and retained exceptions, update public API/schema documentation and changelog.
- [x] Task 4.3: Produce accepted immutable commit and receipt manifest for CareOps including schema fingerprint, resolved versions/features, supported platforms, artifacts and open limitations; no parent pin advance before this evidence.
- [x] Task 4.4: Conductor — review and verify phase (workflow.md); apply accepted fixes, record rejected/cross-owner work, receipts, clean-tree check and explicit next-phase decision.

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


Registry changes are coordinated with their current writer. This planning revision
does not close an implementation phase or authorise publication.

## Dependency sequencing refinement — 22 October 2026

Tracks 93 sha2, 94 tempfile and 96 proptest gate only demonstrated affected migration tasks after inventory classification; they are not whole-track prerequisites. These tracks qualify existing retained consumers/primitives; Polars still owns real format migration and full process-interruption/durability/replay acceptance. Do not repair the obsolete pseudo-Parquet format or introduce a permanent legacy backend.

## Prospective inventory and dependency gate — 23 October 2026

Preserve the completed inventory and phase decisions above. Before each remaining affected task, classify digest/staging/property-test targets as removed, required or independent; record the source path, owner, exact blocked migration task, prerequisite receipt and acceptance oracle. Record no-target decisions explicitly without claiming adoption. Tracks 93/94/96 are not blanket prerequisites for Track 70; unresolved required work blocks only the task that consumes it. This revision does not retroactively certify the new classification or reopen completed tasks.

## Maintenance follow-up — issue #531, 20 December 2026

The completed phases and their receipts remain historical. Track this bounded
follow-up here under the existing owner; the
[dependency decision](adr-polars-dependency-qualification.md#maintenance-decision--20-december-2026-issue-531)
defines source, compatibility and native acceptance requirements.

- [ ] Qualify normal-resolver `object_store 0.14.3` in both active locks while preserving the Polars/Arrow source pair, functionality and advisory policy; review the complete changed dependency closure and confirm actual humantime package removal.
- [ ] Reconcile the existing #505 branch with current main, preserve the useful FFI regression repair, and obtain fresh default/native, independent-reader, platform, consumer, coverage and policy evidence on the final received source and locks. Receiving #505 first is coordination, not a prerequisite for the resolver update.
- [ ] Retain visible bincode/chrono/chrono-tz dispositions pending supported upstream changes and their required compatibility oracles; record any feature-reduction experiment separately from accepted functionality. Coordinate custom_derive with the current [Track 49 owner](../49-distributed-mpi-grpc-state-synchronization/handoff.md), preserving MPI and the historical Track 35/88 decisions.
- [ ] Record actual command/artifact receipts and remaining blockers in the handoff, then review the #501/#504/#521 dispositions and refresh receiving-source acceptance evidence. No automatic phase relabelling, downstream pin advance or publication.
