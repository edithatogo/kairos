# Test matrix

| Gate | Required evidence | Current acceptance |
|---|---|---|
| Bounded claim validation | Predeclared case decisions, file-fixity comparison and exact second-run reproduction. | [22-case result](claim-contract/results.json) reproduced on macOS ARM64 and Linux x86-64. |
| CPU checkpoint branching and rollback | [Exact Cargo selectors](branching-protocol.md#run), tick-zero replay, same-tick cancellation and lifecycle oracles, both RNG controls and second-run reproduction. | [Execution receipts](handoff.md). |
| Matched checkpoint timing and memory | [Six workload rows](branching-protocol.md#matched-timing-and-memory-comparison) with exact outcome equality, paired wall time, peak RSS and independent reproduction. | Protocol defined. Measurement pending. |
| Novelty | Specific claim survives current primary-source comparator review; generic Rust/ECS/GPU/TimeWarp labels are insufficient. | Pending for this track |
| Held-out effects | Independent cases support predeclared endpoints and uncertainty; ablation identifies mechanism. | Pending for this track |
| Reproducibility | A second runner reproduces accepted bounded results from exact public permitted artefacts. | Pending for this track |
| Claims | No superiority/causal/clinical-validity statement exceeds evaluated workload and evidence. | Pending for this track |
| Capability/claim consistency | node scripts/validation/validate-frontier-evidence.mjs and node --test tests/conformance/frontier-evidence-check.mjs | Structural check only; no new runtime claim |
| Phase registry | pwsh -NoProfile -File scripts/validate_conductor_phase_gates.ps1 | Required before phase closure |
| Clean source publication | pwsh -NoProfile -File scripts/validate_conductor_git_closeout.ps1 -RequireCleanWorkingTree | Required after the reviewed pushed commit |

Use the real native/scientific commands selected by the phase owner from existing Cargo targets and independent references. Missing hardware/data/toolchains are recorded as unavailable, never a passing simulated result. Test selection must exercise the advertised behaviour and invalid-input paths. Capture command/cwd/revision/feature set, toolchain/environment, input/seed/hash, output hash and exit status. A receipt from another revision is historical until impact is assessed.

