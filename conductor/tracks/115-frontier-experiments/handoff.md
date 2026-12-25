# Handoff

## Fresh-process resource runner — 27 November 2026

The locked Rust example runs the two strategies from the same frozen fixture.
The Python driver verifies the `149d2535` agreement receipt, preserves the six
workloads and requires their untimed batch digests to agree before collecting
resource endpoints. It checks CPU idle before, during and after each child,
records the balanced orders for both passes and retains raw receipts for
incomplete pairs. The batch digest includes the live pending event handle.
[Runner and commands](checkpoint-resource/README.md).

The optimized example built with Rust 1.99.1 and `engine-checkpoint`. The
original fixture target compiled with `--no-run`. Twenty-two synthetic
runner tests passed. Four digest-only smoke children used seeds 9200–9207 at depth 1.
Both strategies matched for the 16 forward outcomes and 40 rollback outcomes.
The saved 1,344-outcome proof was verified by digest. Each measurement row
still has zero elapsed-time or peak-RSS pairs.

The runner work starts from `2e060fe0217f5e109a88d0110e00acdfb44341d0`.
Local receipts are under `/Users/doughnut/.codex/worktrees/kairos-t115-rollback.pOb8Cf/runner.b2dRNZ/evidence`.

| Receipt | SHA-256 |
|---|---|
| `build.log` | `f614416ba8816a71663895b17669218488d8afacfc36fdfadc156b2f1e37a457` |
| `fixture-compile.log` | `a3be6ab665a72c98835200b98b33d3146c53fdd058a68b7e8c61d91851d64a04` |
| `synthetic.log` | `bfdc4d04a1de7e38a692c47096d38649812c1350fec939e495467d1aafb05a11` |
| `child-smoke.log` | `7fe7b7b913896f2176ac953f5e938891737b7d6abd8a1aa18753dd8a7f4e1db3` |

The resource pass still requires an otherwise idle host. The runner applies
a 95% idle floor to the before and after checks and to the launch-to-reap
window after accounting for child CPU. Short intervals require enough native
CPU ticks to resolve the idle allowance. A completed comparison still
needs independent reproduction under the frozen protocol.

## Six-workload agreement and resource blocker — 27 November 2026

The scaled fixture was reviewed and frozen as `149d2535586c5966cefed43506f3e3bf6a05cba5`
before opening replicates 9400–9463. Both checkpoint and fresh tick-zero
strategies agreed exactly on scheduler and world bytes, model state, addressed
RNG checkpoints, and ordered dispatches with IDs and raw draws. The checker
also verified the scaled clocks, the sole pending successor event's full
identity, stale-handle behavior, and the two RNG controls. The smoke batch
9200–9207 passed first. Both original depth-one selectors passed from the
frozen commit. [Exact commands](test-matrix.md#scaled-output-agreement).

| Prefix rounds | Forward outcomes matched | Rollback outcomes matched |
|---:|---:|---:|
| 1 | 128 | 320 |
| 256 | 128 | 320 |
| 4096 | 128 | 320 |
| Total | 384 | 960 |

The correctness tests used the locked optimized `engine-checkpoint` target,
Rust and Cargo 1.99.1 (`aarch64-apple-darwin`), and macOS 27.2.1. The
optimized test binary SHA-256 is
`85849d7a3f8e831ea6f09117b4867cab8691d26df3fb67e26f868b1ff6720cc6`.
All four selectors exited zero. Logs, exact working directory, lock and
source digests, and host reads are retained under `/Users/doughnut/.codex/worktrees/kairos-t115-rollback.pOb8Cf/comparison.vlagNp/evidence`.

| Receipt | SHA-256 |
|---|---|
| `held-out.log` | `3d9dcedf9c47e0c5384a392bd2ebc1234675936c22bf3d39c8b11b6c5104b5c4` |
| `smoke.log` | `f1f803ce07721de9097c7f29add0f60f03bb9d70f32a2bebcf4f0fbd3f692bda` |
| `frozen-forward-regression.log` | `571559439b2132c3553beb7f7e91cf307bb4f6a5ac1ae1a8535813abc2b54082` |
| `frozen-rollback-regression.log` | `5f86173ac5551530190f7a3f628eb72e1bd07ca697326380d201297431bf5a12` |
| `host-preflight.log` | `2f49dd1ed9c3724ca09132a4cd6381c837c72cb6d4ecaae042a0b9f58220dfc1` |
| `host-recheck.log` | `7e9c511918c197a2022cdab32640c92bc41eeae06832e60ebaba62b001004479` |

**Elapsed time and peak RSS are blocked.** The 10-logical-CPU host reported
0.0% CPU idle in both `top` samples at 03:46 AEST and in both samples at
03:51 AEST after the tests exited. The Android emulator processes still
consumed several CPU cores. Every workload has zero of 20 paired
observations for each resource endpoint. The resource pass requires an idle
host and the protocol's fresh-process runner for the two strategies, including
canonical digest verification and the paired sampling schedule.
[Matched protocol](branching-protocol.md#matched-timing-and-memory-comparison).

The work is local to `codex/track115-adversarial-rollback-20261127`.
GitHub returned `7cd0b182dda61949e8f17592e7d78def523337fd`
for `main` and no matching remote branch at this checkpoint. Track 115
remains In Progress.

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

