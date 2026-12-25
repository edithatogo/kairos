# Test matrix

| Gate | Required evidence | Current acceptance |
|---|---|---|
| Bounded claim validation | Predeclared case decisions, file-fixity comparison and exact second-run reproduction. | [22-case result](claim-contract/results.json) reproduced on macOS ARM64 and Linux x86-64. |
| CPU checkpoint branching and rollback | [Exact Cargo selectors](branching-protocol.md#run), tick-zero replay, same-tick cancellation and lifecycle oracles, both RNG controls and second-run reproduction. | [Execution receipts](handoff.md). |
| Matched checkpoint timing and memory | [Six workload rows](branching-protocol.md#matched-timing-and-memory-comparison) with exact outcome equality, paired wall time, peak RSS and independent reproduction. | All 1,344 held-out outcomes matched. The fresh-process runner passed synthetic checks. Elapsed time and peak RSS await an idle host. [Runner](checkpoint-resource/README.md) · [Receipt](handoff.md#fresh-process-resource-runner--27-november-2026). |
| Novelty | Specific claim survives current primary-source comparator review; generic Rust/ECS/GPU/TimeWarp labels are insufficient. | Pending for this track |
| Held-out effects | Independent cases support predeclared endpoints and uncertainty; ablation identifies mechanism. | Pending for this track |
| Reproducibility | A second runner reproduces accepted bounded results from exact public permitted artefacts. | Pending for this track |
| Claims | No superiority/causal/clinical-validity statement exceeds evaluated workload and evidence. | Pending for this track |
| Capability/claim consistency | node scripts/validation/validate-frontier-evidence.mjs and node --test tests/conformance/frontier-evidence-check.mjs | Structural check only; no new runtime claim |
| Phase registry | pwsh -NoProfile -File scripts/validate_conductor_phase_gates.ps1 | Required before phase closure |
| Clean source publication | pwsh -NoProfile -File scripts/validate_conductor_git_closeout.ps1 -RequireCleanWorkingTree | Required after the reviewed pushed commit |

Use the real native/scientific commands selected by the phase owner from existing Cargo targets and independent references. Missing hardware/data/toolchains are recorded as unavailable, never a passing simulated result. Test selection must exercise the advertised behaviour and invalid-input paths. Capture command/cwd/revision/feature set, toolchain/environment, input/seed/hash, output hash and exit status. A receipt from another revision is historical until impact is assessed.


## Scaled output agreement

Use the smoke seeds first, then run the reserved seed batch from the frozen
source. Both selectors require `engine-checkpoint` and run the two workload
shapes at prefix depths 1, 256 and 4096.

```bash
rustup run 1.99.1 cargo test --release --locked --offline -p kairo-ecs-bench \
  --features engine-checkpoint --test held_out_checkpoint_branching -- \
  --exact matched_checkpoint_workload_smoke_agrees --nocapture
rustup run 1.99.1 cargo test --release --locked --offline -p kairo-ecs-bench \
  --features engine-checkpoint --test held_out_checkpoint_branching -- \
  --exact held_out_matched_checkpoint_workloads_agree --nocapture
```
