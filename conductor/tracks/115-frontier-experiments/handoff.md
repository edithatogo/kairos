# Handoff

## CPU rollback and matched resource protocol — 27 November 2026

All 12 added replicates (9120–9131) matched fresh tick-zero runs. Both late
restores recovered the tick-5 clock, kept B cancelled and preserved the
live tick-7 event handle. The successor's service draws matched full replay.
Rewinding before cancellation recovered B's pending service and discarded
the speculative successor and its queued event. Rewinding to tick 2
allowed the earlier routing intervention. The 12 forward replicates and both RNG controls
also passed. [Fixture and exact selectors](branching-protocol.md#run).

Independent review by Codex reviewer `01a218b5-9298-7492-ae82-ef5ea46e1d15`
required direct clock and pending-handle checks, matching replay horizons,
and explicit cut boundaries, seed order and state lifetimes. All four
findings were addressed. A second run from the frozen source export with a
separate target reproduced both tests on the same macOS ARM64 host.

Both runs used Rust and Cargo 1.99.1 on macOS 27.2.1 and exited zero.

```bash
rustup run 1.99.1 cargo test --locked --offline -p kairo-ecs-bench \
  --features engine-checkpoint --test held_out_checkpoint_branching -- \
  --nocapture --test-threads=1
```

The input is base `7cd0b182dda61949e8f17592e7d78def523337fd` plus the
frozen fixture and protocol patch, SHA-256
`af7df875cf516f4adaa699188af199e1f3ca3c503c211b4d3d04f36a3a4aec91`.
The before/after source and lock SHA-256s and exact working directories
are in the logs under `/Users/doughnut/.codex/worktrees/kairos-t115-rollback.pOb8Cf/evidence`.

| Receipt | SHA-256 |
|---|---|
| `rollback-primary.log` | `0c5bccfe7a78869edbd14c8f1a560a7c24e36089a5e40a41b72883ae7e1d83c5` |
| `rollback-reproduced.log` | `b0ac4c926753b70e59214e844cc572521ed879aa5a66fc6f5ca0c4093130be4f` |

The six resource workloads use matched outputs, paired elapsed time and peak
RSS. Timing, memory, planner and hybrid evaluation remain open. Track 115
remains In Progress. [Matched comparison](branching-protocol.md#matched-timing-and-memory-comparison).

## CPU checkpoint branching — 26 November 2026

The [protocol and fixture](branching-protocol.md) were frozen together in
`bc02f0e842aab7f05857868f13c654041aeeaa35` after an independent source
review. The review added exact live entity rosters and a check of the
restored intervention clock before the next dispatch.

The primary run passed all 12 replicates, 9100 through 9111, with Rust
1.99.1 on macOS ARM64. The two branches matched their separate tick-zero
replays in dispatch order, raw draws, cursor positions and final state.
Retiring entity (1, 0) left the control intact. Its successor (1, 1) reused
the slot and started its service cursor at zero. A's second addressed
service draw matched across both arms. Resetting A's cursor caused exactly
its first draw to repeat. The inserted routing event shifted A's second
draw from word 4 to word 6 in the same-seed global-stream control.

The [frozen Cargo selector](branching-protocol.md#run) exited zero in
`/Users/doughnut/.codex/worktrees/kairos-ponytail-simplification/kairos`.
The primary log includes the source and toolchain digests and all replicate
outcomes. It is retained at `/Volumes/PortableSSD/kairos-ponytail-batch.vDfOUaPn/evidence/branch-primary.log`,
SHA-256 `0862d0654e9c24f489119a8a989da60955e0dc13096dbc390f8df1650706b4af`.

An independent runner rebuilt and ran the same selector offline with Rust
and Cargo 1.99.1 in `/Volumes/PortableSSD/kairos-ponytail-batch.vDfOUaPn/branch-reproduction`. It verified the two
frozen source digests before and after the run, exited zero and reproduced all
12 results on macOS ARM64. The receipt at
`/Volumes/PortableSSD/kairos-ponytail-batch.vDfOUaPn/evidence/branch-reproduced.log` has SHA-256 `5236af4bfdf41b061b918dcd92a4e3039db90a2ee7a35c6c01b6680e99d19cb3`.

Chat `01a21056-b5b2-7591-9981-88554b9d38ec` owns this fixture and evidence.
The result concerns replay semantics for the frozen CPU workload. Timing
and broader lifecycle, rollback and hybrid evaluation remain open. Track 115
remains In Progress.

## Proposed non-HPC checkpoint comparison — 25 November 2026

The [branching protocol draft](branching-protocol.md) defines a held-out
entity-lifecycle comparison against full replay with conventional CRN, with
negative controls for draw order and cursor restoration. It has not been run
or preregistered. The existing claim-validation result is unchanged. Next:
independently review and freeze the implementation, source, fixture and
oracle before measuring the held-out cases. No new claim, paper, executor
selection or phase advancement follows from the draft.

Independent protocol review separated cursor restoration from dispatch-order
controls and required a pre-fork draw by the retired generation. Those
changes are reflected in the draft; review of the frozen runnable case and
preregistration are still pending.

Chat `01a21056-b5b2-7591-9981-88554b9d38ec` owns the protocol draft in
`/Users/doughnut/.codex/worktrees/kairos-ponytail-simplification/kairos`;
the draft was recovered unchanged from `d528c1e8` on 26 November.
No native operation was run for this draft. The separately qualified
[Track 111 performance scope](../../archive/111-measured-performance/handoff.md)
is closed; its evidence does not accept this protocol or its results.

## Claim validation experiment

The protocol and harness were committed as `d8ba90e` before evaluation.
The macOS ARM64 and Linux x86-64 runs of Node 26.13.1 produced identical
decisions for all 22 cases against the frozen `077721d` validator. Linux
ran in a network-disabled Apple Container with the source mounted read-only.
Independent review accepted the protocol before execution and checked
the resulting case decisions and digests.

Both checks accepted six valid controls and rejected four file-integrity
defects. The typed validator rejected eight additional defects, spanning
installation, native execution and benchmarking. The SHA-256 baseline
accepted those eight internally consistent bundles. Each typed rejection
had its intended diagnostic. The result met the preregistered rule.

Both checks accepted four false assertions when their metadata and file
hashes agreed. Those cases changed a lock digest, relabelled a GPU,
rehashed an empty Arrow output or claimed the legacy Sobol sequence
matched the reference. Execution and scientific claims still require
their source-bound evidence and independent oracles.

The planner needs a frozen decision rule and held-out matched workloads.
Branching needs shared checkpoint evidence across lifecycle and rollback
cases with full-replay and conventional CRN comparators. Hybrid evaluation
needs a coupling contract and an independent reference model. Track 115
remains In Progress.
[Protocol](claim-contract/protocol.md) · [Exact results](claim-contract/results.json) ·
[Execution receipt](claim-contract/execution.json).

Updated 7 November 2026. Status: Spec Approved; no implementation phase is accepted by this registration.

## Summary

Evaluate specific research advances beyond established ingredients with falsifiable hypotheses, held-out workloads and publicly reproducible evidence.

## Files changed

This track's specification, plan, metadata, contract, risk register, test matrix and index; coordinated programme records and registries. Runtime changes and hosted outcomes are recorded separately in the integration receipt.

## Contracts consumed

AGENTS.md, existing core/FFI/conformance/versioning contracts, the approved [programme](../../frontier-programme-20261107.md), Tracks 110, 111, 112, 114.

## Contracts changed

The programme establishes immediate Rust-only support; this track qualifies its own specific outcomes. No release/publication or downstream-pin acceptance follows from track registration.

## Tests added

Each implementation phase must add or identify the distinguishing oracles in test-matrix.md. Structural manifest/track checks are not native execution or scientific validation.

## Known risks

Feature breadth can outrun scientific support. Cap scope to falsifiable experiments, retain negative results and do not promise exceeding every competitor.

## Follow-up issues

Execute the unchecked tasks in plan.md with original owner handoffs. Keep unsupported capability claims and release gates blocked until their evidence exists.

## Integration notes

Use isolated bounded worktrees. The root integration packet combines disjoint changes after review; actual commit/PR/CI outcomes go in the programme integration receipt. Preserve old immutable receipts.

## Phase closeout evidence

No phase is closed. Record $conductor-review, accepted fixes, commit SHA, pushed ref, scripts/validate_conductor_git_closeout.ps1 -RequireCleanWorkingTree and the next-phase decision only when they occur. Current planning status is not execution evidence.

