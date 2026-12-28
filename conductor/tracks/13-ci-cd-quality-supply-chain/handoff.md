# Handoff — 13 CI/CD, Code Quality & Supply Chain

## Security PR reconciliation — 25 November 2026

PR #395 adds a blocking check for high-severity zizmor findings and unsafe
checkout credential handling. Git checks the common floating refs. The audit
runs with the checksum-verified binary and an empty process environment apart
from its path and home. SARIF publication remains a separate GitHub step.
The tested tree merged as 161c0bfd. [PR #395](https://github.com/edithatogo/kairos/pull/395) ·
[Hosted security check](https://github.com/edithatogo/kairos/actions/runs/45416572707).

PR #386 applies network isolation to the existing pedantic workflow scan on
GitHub-hosted Linux. The workflow checks that the scanner runs unprivileged in
a fresh network namespace, then publishes the report from the runner. The
central four-layer rollout still requires its own Kairos qualification. The
published Apple Container workflow is scoped to Paignia. [PR #386](https://github.com/edithatogo/kairos/pull/386) ·
[Central rollout](https://github.com/edithatogo/repository-standards/pull/126) ·
[Published Paignia workflow](https://github.com/edithatogo/repository-standards/pull/182).

Runner egress monitoring through StepSecurity remains a separate integration.
Renovate and the existing CI checks cover dependency updates and static
validation.

## Pull request and worktree reconciliation — 24 November 2026

| Merged replacement | Superseded PRs read back closed | Successful PR workflows | Successful main workflows |
| --- | --- | ---: | --- |
| [#457](https://github.com/edithatogo/kairos/pull/457) | [#383](https://github.com/edithatogo/kairos/pull/383), [#387](https://github.com/edithatogo/kairos/pull/387), [#390](https://github.com/edithatogo/kairos/pull/390), [#396](https://github.com/edithatogo/kairos/pull/396), [#397](https://github.com/edithatogo/kairos/pull/397) | 15 | 18 at `4eff4799` ([core run](https://github.com/edithatogo/kairos/actions/runs/45389635756)) |
| [#458](https://github.com/edithatogo/kairos/pull/458) | [#363](https://github.com/edithatogo/kairos/pull/363), [#365](https://github.com/edithatogo/kairos/pull/365), [#392](https://github.com/edithatogo/kairos/pull/392), [#449](https://github.com/edithatogo/kairos/pull/449) | 27 | 22 at `b7e138a4` ([core run](https://github.com/edithatogo/kairos/actions/runs/45395659128)) |

PR #457 restores the Conductor issue template, migrates the Renovate
dashboard configuration with a strict enabled-state check, and records the
accepted dependency reuse and receiving handoff decisions. PR #458 applies
the existing Cargo advisory, ban, license and source policy, refreshes the
reviewed action and Rust dependency pins, and removes the duplicate Linux
Conductor workspace run. Linux still runs its exact setup suite and Windows
runs both existing suites. The first Arrow run exposed an outdated standalone
cohort lock. The corrected head verified the cohort fixture on Linux, macOS and
Windows. The refreshed standalone FMI example produced identical FMI 2 and FMI 3
traces locally. [Corrected Arrow run](https://github.com/edithatogo/kairos/actions/runs/45392065640).

The exact previous-main workspace comparison passed with 38,109 of 43,112
lines covered on both commits. Core line coverage was 96.96% against the 90% floor.
[Main coverage run](https://github.com/edithatogo/kairos/actions/runs/45395659128).

- PR #386 needs a matching self-hosted Linux runner and its configured
  offline image. The repository runner list was empty at readback and the
  central workflow draft remains open. [PR #386](https://github.com/edithatogo/kairos/pull/386) ·
  [Central workflow](https://github.com/edithatogo/repository-standards/pull/126).
- PR #395 proposes a StepSecurity action outside the current repository
  Actions allowlist. Its Dependabot and local hook additions duplicate
  dependency update and static checks already maintained here. [#395](https://github.com/edithatogo/kairos/pull/395).

The branch comparison covered 123 remote and 48 local refs beginning at
`04ba57c4`. The cleanup removed 16 remote and five local tips after verifying
recovery bundles. Live processes still hold the missing checkout for PR #456,
so its Git registration and branch are retained. The active primary checkout,
divergent local `main` and conflicting topic refs are preserved. [PR #456](https://github.com/edithatogo/kairos/pull/456).

Chat `01a1fd18-51c7-7963-a3cc-d262d54582ba` coordinated GitHub PR and branch
changes from the isolated standard worktree
`/private/tmp/kairos-pr-reconcile.4W9foC/workspace`. The linked PRs identify
the affected source paths and their hosted checks.

## Current Rust 1.99 policy reconciliation — 2026-10-05

Current `ci-core.yml` policy uses Rust 1.99.0 for stable verification, workspace
checks, and WebAssembly checks. Pull-request routing may skip those lanes only
for non-empty diffs fully covered by the known non-Rust allowlist. Empty,
unclassified, or Rust-relevant diffs run them, and every main push runs them.
The dated September 29 notes below record the earlier 1.76/1.77 policy and are
retained as historical evidence; they are superseded for current routing by this
reconciliation and the active workflow. The PR-only skip-guard remains a PR
context, not a push-required context. This local candidate does not establish
hosted acceptance.

## Summary

CI and supply-chain gates now cover core Rust quality, binding smoke workflows, conformance fixture validation, benchmark smoke checks, dependency policy, and workflow security checks. This pass also wires the Track 07-13 hardening validator into the conformance workflow and keeps release/registry actions out of local validation.

The latest pass tightens Track 13 metadata validation so every checked-in `.github/workflows/*.yml` file must have an explicit workflow name, trigger block, and top-level permissions block. It also checks that both `ci-policy.yml` and `workflow-security.yml` inventory every workflow, closing the gap where newer workflows could exist without being named in the policy gates.

A dedicated offline supply-chain gate now lives at `scripts/validate_track13_supply_chain.ps1`. It runs the existing Track 13 metadata validator, verifies `cargo metadata --no-deps --format-version 1`, and executes cargo-deny advisory/source checks plus `cargo audit` only when those tools are installed locally. Missing advisory tools are reported as skipped instead of failing the local gate.

## Files changed

Current R2 slice:

`.github/workflows/conformance.yml`
`.github/workflows/benchmark-smoke.yml`
`renovate.json`
`.github/workflows/actions-security.yml`
`.github/workflows/codeql.yml`
`.github/workflows/ci-policy.yml`
`.github/workflows/ci-skip-guard.yml`
`.github/workflows/workflow-security.yml`
`deny.toml`
`rust-toolchain.toml`
`scripts/validation/validate-track13-metadata.mjs`
`scripts/validate_track13_supply_chain.ps1`
`conductor/tracks/13-ci-cd-quality-supply-chain/test-matrix.md`
`conductor/tracks/13-ci-cd-quality-supply-chain/handoff.md`

Earlier Track 13 pass:

`.github/workflows/ci-core.yml`
`.github/workflows/docs.yml`
`.github/workflows/ci-bindings.yml`
`.github/workflows/package-dry-run.yml`
`.github/workflows/release.yml`
`.github/workflows/release-attestations.yml`
`.github/workflows/benchmarks.yml`
`.github/workflows/fuzzing.yml`
`.github/workflows/docs-quality.yml`
`.github/workflows/nightly.yml`
`scripts/validate_conductor_setup.ps1`
`conductor/tracks/13-ci-cd-quality-supply-chain/test-matrix.md`

## Contracts consumed

`conductor/workflow.md`
`conductor/contracts/conformance-contract.md`
`conductor/contracts/package-release-contract.md`
`conductor/contracts/supply-chain-contract.md`

## Contracts changed

None.

## Tests added

Workflow existence checks, Rust metadata checks, cargo-deny/audit gates, Dependabot coverage, CI skip guard checks, offline conformance checks, Track 07-13 hardening, benchmark smoke checks, explicit workflow permissions checks, and dynamic workflow inventory checks are documented in `test-matrix.md`.

The new offline supply-chain gate adds a local PowerShell entrypoint for the Track 13 metadata validator plus `cargo metadata`, with advisory scanners skipped cleanly when unavailable.

## Validation

- `node scripts/validation/validate-track13-metadata.mjs` passed on 2026-05-08.
- `node tests/conformance/track07_13_hardening_check.mjs` passed on 2026-05-08.
- `node tests/conformance/track12_20_evidence_check.mjs` passed on 2026-05-08.
- `node scripts/validation/validate-track13-metadata.mjs` passed on 2026-05-07.
- `pwsh -NoProfile -File scripts/validate_track13_supply_chain.ps1` passed on 2026-05-08.
- `node tests/conformance/track07_13_hardening_check.mjs` passed on 2026-05-07.
- `node tests/conformance/track12_20_evidence_check.mjs` passed on 2026-05-07.
- `pwsh -NoProfile -File scripts\validate_conductor_setup.ps1 -SkipCargo` passed on 2026-05-07.
- `git diff --check -- .github/workflows/ci-policy.yml .github/workflows/workflow-security.yml .github/workflows/codeql.yml scripts/validation/validate-track13-metadata.mjs conductor/tracks/13-ci-cd-quality-supply-chain` passed on 2026-05-07 with only line-ending normalization warnings.

## Known risks

Binding, package, benchmark, and fuzz jobs require checked-in manifests or harness directories before their workflow jobs can run successfully. Workflow inventory drift is now a validator failure rather than a manual review-only risk.

## Integration notes

Tracks 07-13, 14, 15, 20, 25, and 28 consume these gates directly. Keep future workflow changes aligned with `conductor/quality-gates.md` and `conductor/delivery-readiness-checklist.md`.

No release, registry, or remote publication side effects were performed.

## 2026-09-29 post-integration CI follow-up

Base: `dc8ba8f5f68168456f1e8710b62b5e59060eb8f3` (main after PR #154).
Working tree: `/Users/doughnut/Documents/careops-sim/.worktrees/kairos-docs-ci-dedup-154`.
The required Rust core context now aggregates stable verification, a Rust 1.76
locked library/binary compile, and a Rust 1.77 locked wasm-export compile. The
first hosted 1.76 attempt used stable because the repository toolchain file
overrides `rustup default`; an explicit `cargo +1.76.0` invocation then exposed
that current `wasm-bindgen` requires Rust 1.77. The Wasm crate now declares that
floor and has its own wasm-target lane. Stable verification runs doctests
separately from the single coverage-instrumented nextest suite. The clap
dependency range and lock were constrained to releases compatible with the
declared core MSRV.

The quality drift receipt now keeps the PR-only skip guard in the five-context
ruleset contract, verifies that its workflow source is present on main, and
expects only four push-capable contexts on an exact main SHA. Its Codecov
configuration requests a `rust-core` project status. Exact-SHA hosted acceptance
is still pending: the trusted-main OIDC upload succeeded on `dc8ba8f`, but GitHub
returned no Codecov project status for that SHA.

Validation on this working tree:

- `actionlint .github/workflows/*.yml` — exit 0.
- `node tests/conformance/quality-frontier-drift-check.mjs` — exit 0; pass,
  pending, drift, unavailable, PR-only guard, and push-check cases covered.
- `node scripts/validation/validate-track13-metadata.mjs` — exit 0; 46 tracks.
- `cargo test --doc --workspace --all-features` — exit 0 on stable; 29.72 s;
  doc-test harnesses compiled and completed across the workspace.
- `rustup run 1.76.0 cargo check --workspace --exclude kairo-ecs-wasm --lib --bins --all-features --locked` — exit 0; no tests were repeated in the core MSRV lane.
- The Rust 1.77 Wasm MSRV lane still requires a fresh hosted result on the updated PR head.
- `just quality-drift` — exit 1 with receipt
  `artifacts/quality-frontier-drift.json`; only the uncommitted source state and
  missing exact-SHA Codecov project status were non-pass. The PR-only skip
  workflow matched main and all four push-required contexts were present.

The manual `Fuzzing Smoke` dispatch on main is run `36556097004`; it completed
successfully on `dc8ba8f5f68168456f1e8710b62b5e59060eb8f3` in 2 minutes. The
scheduler fuzz step and job passed; no crash corpus artifact existed to upload.
Automated review of PR #161 found that the repository's `rust-toolchain.toml`
overrides `rustup default`, so the hosted MSRV step is being changed to invoke
`cargo +1.76.0` explicitly before merge. The initial PR run is not treated as
MSRV evidence; the corrected hosted check must pass. No Track status or phase
closeout was advanced.

## 2026-09-28 quality frontier cross-track handoff

User-authorized issues #120, #121, #122, and #136 required bounded scheduler
quality coverage, one-pass CI, dependency automation, and hosted security gates.
PR #154 integrates the Track 13-owned workflow, Renovate, validation, and test
matrix changes. No public schema or API contract changed.

- Track 01 owns the scheduler source and property tests touched by this work.
  Its handoff records the release-only pending-event accounting correction and
  the deterministic property suite. Track 01 remains under review; this note
  does not advance its status or waive its owner lane.
- Track 06 owns the Python package metadata and binding files touched by this
  work. Its handoff records the declared Ruff test extra and lint corrections.
  Track 06 remains under review; this note does not advance its status or waive
  its owner lane.
- Track 30 owns the stable-toolchain expectation corrected after hosted CI
  installed Rust 1.98 while the matrix still expected 1.95. Its matrix handoff
  and validation record that refresh.

PR #154 hosted Actions at commit `a97d54063c3080e401fc19a17fb8bb1c018b70c8`
passed 61 checks, skipped two conditional jobs, and had no pending or failing
checks. The active `main quality and security gates` ruleset is recorded in
`conductor/quality-frontier-20260928.md`. The first trusted main-push Codecov
upload and hosted Renovate refresh remain post-merge evidence gates; weekly
hosted fuzz and mutation runs also remain due.

## Follow-up issues

No additional follow-up issues were recorded by this Conductor hygiene update.

## 2026-09-29 package-check deduplication

The package dry-run workflow now checks packaging outputs without rerunning
language tests already covered by `ci-bindings` and workspace compilation
already covered by `ci-core`. The Python package and metadata check runs once on
Python 3.14; the binding test matrix still covers Python 3.10–3.14. Julia and
Go package jobs were removed because they only repeated their binding tests and
did not create package artifacts. npm builds once during `npm ci` preparation,
then inspects the package with lifecycle scripts disabled; NuGet restores and
packs the library without rerunning the net10 test project. The PR path filter
includes the workflow file itself. Local `actionlint` and `git diff --check`
passed; hosted Actions must pass on the refreshed PR head before integration.

The changelog, this handoff, and the Track 13 test matrix were updated with the
workflow change. No release or package publication was performed.

## 2026-09-29 quality-frontier drift receipt

Added `just quality-drift`, a read-only GitHub settings readback that records
source context, the active main ruleset, legacy branch protection, Actions
publisher and token settings, private vulnerability reporting, the default-
branch Renovate preset, required check runs bound to the resolved default-branch
SHA, trusted-main Codecov upload/status, and Renovate refresh evidence. The JSON
receipt is written to the ignored `artifacts/quality-frontier-drift.json` path.
It distinguishes `pass`, `drift`, `pending`, and `unavailable`; pending provider
evidence cannot be treated as a pass. The conformance workflow exercises these
states with offline fixtures. Renovate refresh evidence is measured strictly
after the latest merged pull request's GitHub `merged_at`, and duplicate
Codecov upload/status records are reduced to the newest run/status before they
can satisfy the receipt.

Before PR #154 integration, Renovate preset refresh and Codecov upload/status
remain pending. Rerun `just quality-drift` after integration and retain that
fresh receipt with the issue closeout evidence.

## 2026-09-29 Codecov configuration discovery

After trusted-main upload on `8fd4ab83daacfe0494fe16ecde2d320ffa3faef0`, the
CodeCov CLI log said it could not find a config file. The upload job downloaded
`lcov.info` but did not check out repository sources, so the root `codecov.yml`
was absent from its workspace. The job now checks out the exact triggering
commit with credentials disabled before downloading the artifact. The Track 13
metadata validator checks that order. A fresh trusted-main upload and exact-SHA
`codecov/project` status are still required to confirm hosted provider behavior.

## 2026-09-30 selective binding CI follow-up

Pull requests now run a small path-classifier job and only execute binding
checks for changed language surfaces. Shared compiler, crate, FFI, workflow,
conformance, and build inputs fan out to all binding lanes. Unknown paths,
missing diff inputs, and classifier errors run every lane or fail the stable
`Binding CI` aggregate. Main pushes and manual dispatch retain the complete
matrix. Documentation-only changes avoid binding runtimes.

The path trigger covers every pull request so an unlisted/root path cannot be
silently omitted from classification. The `python/kairo_gym` contract suite now
runs at its declared Python 3.9 floor and current Python 3.14; the latter
installs the optional Gymnasium extra and runs Gymnasium's environment checker.
Unit coverage includes C#-only updates, each language map, Gym, shared inputs,
docs-only paths, unknown/root paths, rename/delete pairs, and empty/malformed
input fallback.

Validation is local only at this handoff: `node
tests/conformance/ci-binding-change-classifier-check.mjs`,
`node scripts/validation/validate-track13-metadata.mjs`, `actionlint
.github/workflows/ci-bindings.yml`, and `git diff --check` pass. Hosted Actions
must pass on the exact PR head before integration; no merge was performed.
## Phase closeout evidence

`$conductor-review` completed on 2026-05-08 with no blocking Track 13 findings. Accepted fixes: none required in the workflow surface during this closeout pass. Validation commands passed: `node scripts/validation/validate-track13-metadata.mjs`, `node tests/conformance/track07_13_hardening_check.mjs`, `node tests/conformance/track12_20_evidence_check.mjs`, and `pwsh -NoProfile -File scripts\validate_track13_supply_chain.ps1`. `cargo-deny` and `cargo-audit` were unavailable locally and reported as skipped by the Track 13 supply-chain gate. Git cleanup state: dirty because local Conductor closeout/status edits are pending commit. Commit SHA: `5dd1937566898b2e028ac61dab1e9dd173e6d919`; pushed ref: `origin/main`. Strict cleanup gate `validate_conductor_git_closeout.ps1 -RequireCleanWorkingTree` remains pending until these local closeout edits are committed. Next-phase decision: Track 13 is Done for the current CI/CD and supply-chain scaffold; future mandatory advisory scanner installation or release hardening belongs in Track 20 or a scoped follow-up.

## Follow-up evidence — issue #122 npm bundle remediation candidate (2026-09-30)

The package dry-run now prepares the locally repacked, registry-integrity-pinned npm 12.1.0 CLI before `npm ci`, validates the resolved top-level patched dependencies, then runs npm version/help, audit, and audit-signature checks on the minimum Node 22 runtime supported by npm 12. Bootstrap no longer suppresses generator or locked-install failures. Local validation in the isolated Kairos candidate passed: generator `--check` twice with identical artifact SRI; clean bootstrap-tools `npm ci`; npm version/help; runtime resolution validator; `npm audit` (zero vulnerabilities); `npm audit signatures` (196 registry package signatures and 91 attestations); and `git diff --check`. Hosted Actions execution and Dependabot/Security readback after integration are still pending; do not mark alerts #64–66 or issue #122 closed from local evidence.

## Issue #32 shared scanning gate

CodeQL and Scorecard wait for SARIF processing, then call the shared organization gate pinned to `c3e51f894a500198e67c864a1f0c460ba72e12cd`. High/critical alerts matching the analyzed commit fail the action; API errors fail closed. No repository-local alert enforcement script is retained. The metadata validator guards processing order and SHA pinning. Hosted exact-head and post-merge evidence remain required.

Local evidence (2026-10-01, base `063e95491e54dbc23e79d017bb50c7ea16e123bc`): Track13 metadata, Track07-13 and Track12-20 conformance, actionlint for both workflows, and diff whitespace checks passed. The exact pinned upstream Python script was fetched to a temporary file and executed with mocked alert API responses: high and critical exit 1; medium, empty and another commit exit 0; API failure exits 1; pagination traverses all mock pages. No synthetic alerts were published.

## 2026-10-03 PR #199 Conductor validation repair

PR #199's hosted run `37122830207` failed for two independent reasons. Ubuntu's
`cargo test --workspace` compiled `optimistic_runtime.rs` with default features,
although its imports are available only with `time-warp`; that integration test
now has a crate-level feature gate. Windows' shallow checkout omitted historical
ledger commit objects, correctly triggering 48 git-closeout errors;
`validate-conductor.yml` now requests `fetch-depth: 0`. No ledger entries or
validators were changed or skipped. The test gate is a Track48 dependency on
Track13's workflow and is recorded here under the Track13 workflow contract.

Local verification at `be54595e3fad310f952389520632cf9af6900e92`, with explicitly
bound Rust 1.98.1 Cargo/rustc/rustdoc, passed: `cargo test --workspace --locked`
(305 tests across 96 targets), `cargo test -p kairo-ecs-pdes --features
time-warp --locked` (79 tests), `pwsh -NoProfile -File
scripts/validate_conductor_setup.ps1 -SkipCargo`, `actionlint
.github/workflows/validate-conductor.yml`, and
`node scripts/validation/validate-track13-metadata.mjs`. The pre-fix default
PDES package test reproduced the missing-import failure (exit 101) at
`e3306f4ca3e560b81725a1b07a275d98643caefe`. Receipts and logs are local under
`artifacts/track48-conductor-repair/`. The original hosted run remains failed;
exact-head hosted rerun evidence is pending, so no hosted pass is claimed.

## Website dependency mitigation integration — 2026-10-05

Bounded follow-up to public advisory GHSA-ch52-4w7c-c8xp / alert69: website lock resolves http-cache-semantics4.3.0, with a separate website adapter retaining the existing hash-pinned source mitigation. Unmodified official4.3 fails189/248 security/compatibility cases; a composed scratch mitigation passes248/248. Version4.3 is not claimed as an official security fix. Bootstrap4.2 generator and EXC199 approval/source binding stay unchanged. Docs and Docs Quality invoke the website adapter, fail on raw npm audit at moderate severity, run its offline fail-closed tests and the actual248-case installed-source regression, and retain versions/source hashes/raw audit/logs in a distinct artifact. Final integrated source, actual install/build, independent review and exact-head hosted results remain required; this entry is an implementation handoff, not an executed-gate or deployment claim. No new policy exception or broader Track45/13 phase completion is asserted.


## Website cache mitigation local qualification — 2026-10-05

At integrated source `3cdcc6b62ecbb29567451208b3d513d8e2477a74`, a clean website install, raw npm audit (zero findings), released-source unsafe-reuse negative control, exact-source mitigation, 248-case installed-source regression, and 27 combined adapter/evidence tests all exited zero. The actual package manifest and BSD licence match the verified 4.3.0 archive; the installed index matches SHA-256 `1c7d64faf562b93a3a989fe931aec6877b18c4f3e18b7822bb8647e1b3e2678e`. The completion verifier accepted the real evidence bundle and bound its payload/source hashes to that checkout. Local Node was 26.10.0 and npm 11.19.1; hosted Node 24 remains a separate gate.

The same source passed `npm --prefix website run check:all`, all four LLMS renderer contracts, and actionlint for both docs workflows. Earlier focused search/workflow/SOTA/learning/notebook and Conductor phase/DAG/artifact checks passed on the reviewed source preparation. Exact command logs, exit status, source identities, the real completion manifest and local static build archive are retained through the managed security artifact store. Initial fixture failures are retained separately; macOS system temporary-path aliases are canonicalized in the test fixture while the production evidence-path check remains strict.

Replacement is atomic per package index after validation of the complete discovered tree; it is not a filesystem transaction across multiple packages. Failed writes fail the job and idempotent reruns remain supported. The bootstrap 4.2 helper and EXC199 remain byte-identical. Independent source/lock review found no implementation blocker; hosted exact-source checks, retained CI readback, merge and deployment are still pending. No official upstream security fix, new exception, clinical acceptance or release approval is claimed.

## Archive source and selective CI integration — 2026-10-05

The accepted source bundle `f4734bed2da61533503a4b83ba19a35886b3a6ce` and selective CI bundle `ba784e87126a7d48b6654ae15ff31ac5790b169b` are integrated together. Seven focused suites passed 173 tests locally on Python 3.14.8 with the retained hash lock. The classifier runs archive tests for the exact helper, fixture, lock and test paths; unknown shared changes run all eight binding/archive lanes. Aggregate conformance runs the actual portable shell gate and rejects required lanes that are skipped or fail.

Hosted qualification of this integrated head remains pending. Actual retained-archive readback and Darwin installer qualification are bounded local evidence. Linux native installer qualification and a trusted archive consumer workflow remain open; this integration does not certify release publication, SLSA provenance, or original package compilation.

## Privacy workflow integration follow-through — 10 November 2026

The authorized repository-wide privacy rollout adds the bounded CI/security
maintenance leaf in PR #385. The implementation is pinned to
`edithatogo/repository-standards@985503bc8eae58e7d6ef36a6e5427d0077e0193c`.
This follow-through adds `privacy-secrets.yml` to the existing `ci-policy.yml`
and both `workflow-security.yml` inventories. It changes no detector pin,
validator, permission, product dependency, track status or release gate.

Track 13 hands the accompanying changelog note to Track 16's release/security
maintenance role; its handoff records the same bounded slice. No completed
track is reopened or newly marked complete. The scanner's isolated Python
3.12 environment is a tooling compatibility profile for Presidio 2.2.366; the
qualified application/default Python 3.15.2 profile remains in place. Source
PR #122 records the shared implementation's 84 tests and hosted qualification.

Validation from PR head `44dbb729d8a243a8c52e37e9319a509a45936851` plus this
focused working diff, with Node 24.22.1 and verified local Python 3.15.2:

- `node scripts/validation/validate-track13-metadata.mjs`: passed, 117 tracks
  checked. Before the repair it rejected the missing privacy-workflow inventory.
- The unchanged `changelog-policy.yml` diff predicate: passed on the proposed
  file list; the negative case omitting `CHANGELOG.md` still failed as required.
- `git diff --check`: passed.

Hosted acceptance for the updated commit remains pending. Existing native
Conductor validation on the preceding head failed on Track 116 closeout
evidence; this leaf neither changes that evidence nor treats the gate as passed.
Required checks and the repository merge protocol remain binding.

Independent review by the privacy-design-review agent found no blocking issue
in this exact working diff: inventory assertions are additive, existing checks
and pins are preserved, and the evidence does not claim hosted acceptance.

## Exact-main coverage recovery — 15 November 2026 (Australia/Brisbane)

This bounded Track 13 CI-maintenance follow-through restores qualification of
exact base `03f038a48cac450a5ec9ee0723bc9360786d539a` using the existing pinned
recovery mechanism. Normal baselines still require all six native, coverage and
aggregate jobs to pass. The coordinator hands one Unreleased fix note to the
Track 16 release-maintenance role; no package version or track status changes.

The chain first broke at `018ef4975f7f146c9fa730381ac3c2bab8b15b60`, run
`42384630128`: the gRPC transient-recovery oracle received two heartbeat
attempts where it expected one, and nextest stopped before completing the
workspace. That failure remains failed. Its mutating retry/readiness behavior
needs a separate source-owned repair; rerunning it is not the coverage remedy.

All actual report producers passed on base `03f038a`, run `43597595767`.
The last fully qualified anchor is `ab9834d14e254c9a3138a6ddb75c57a33aa892c3`,
run `42369359619`. The reviewed comparison from anchor to base changes only
documentation/Conductor, website, docs CI and maturity tooling; Rust sources,
native tests, Cargo closure, Rust toolchain and core coverage workflow are
unchanged. This source comparison does not replace numeric qualification.

The new case pins both reports' exact SHA, run, artifact and ZIP digest.
Recovery requires all four real producer jobs to succeed on attempt 1, records
the two failed downstream jobs as failed, verifies both artifact identities and
bytes, and compares base coverage against the fully qualified anchor with zero
tolerance. Candidate coverage must then independently meet the exact-base
zero-regression comparison. Any absent/tampered evidence or numerical regression
still fails; no generic latest-green fallback or producer-only relaxation exists.

The focused regression suite retains the normal six-job, numeric, tiny-drop,
provenance and historical-recovery negatives and adds wrong-head, wrong-run,
wrong-attempt, missing/duplicate/nonterminal/failed-producer cases for this
specific recovery. Source preparation uses GitHub APIs after the executor
became unavailable; no fresh local execution or local lease result is claimed.
Independent review and actual hosted regression/native/coverage checks on the
candidate remain required before merge. No phase or release acceptance follows.

## Community Standards workflow inventory — 22 November 2026

The coordinator's bounded follow-through for PR #417 starts from
`97be8d5897fac0e8e7e1662a7d6f5afe51d46a4d`. Add the existing
`community-standards.yml` caller to `ci-policy.yml` and both
`workflow-security.yml` inventories. Track 13 hands the accompanying Unreleased
changelog note to Track 16's release-maintenance role. The note describes the
shared file gate and distinguishes delivery from required merge-check settings.
The shared action pin, validators, policy requirements, runtime code and track
statuses are unchanged.

Local validation used Node 24.22.3 and verified repo-local Python 3.15.2 in the
isolated checkout at that head plus this working diff:

- `node scripts/validation/validate-track13-metadata.mjs` passed with 117 tracks.
  The preceding run rejected the missing community-workflow inventory.
- The unchanged `changelog-policy.yml` diff predicate accepted the proposed PR
  file list and rejected both the preceding PR list and a negative case omitting
  `CHANGELOG.md`.
- `git diff --check` passed.

Hosted checks on the integrated follow-up remain required. This maintenance
slice does not rerun or qualify Rust execution, scientific behavior or release
readiness, and does not advance a Conductor phase.

## Community Standards concurrency review — 22 November 2026

This bounded Track 13 follow-through starts from PR #417 head
`45fa2612b40cf8de4010750b8c7c03d0360a020d` and implements the unresolved workflow
concurrency review. The community gate now uses the existing `ci-policy.yml`
workflow/ref group and cancels in-progress runs only for pull-request events.
Its four trigger types, main push branch, stable check name, read-only
permissions, ten-minute timeout and reviewed shared-action SHA remain unchanged.
Track 13 hands the required Unreleased note to Track 16; no phase is advanced.

Focused local validation:

- The existing Python 3.15.2 / PyYAML 6.0.3 tooling parsed the workflow and proved
  its entire previous structure unchanged after removing the new concurrency
  block; the block exactly matches `ci-policy.yml`.
- `node scripts/validation/validate-track13-metadata.mjs`: passed, 117 tracks,
  on Node 24.22.3. Repo-local Python 3.15.2 identity was also verified.
- `git diff --check`: passed; only the caller, Unreleased note and this handoff
  change. No runtime, dependency lock or policy gate changes.

Local actionlint/zizmor executables were unavailable; no new tools or native
builds were added for this workflow-only follow-through. Fresh hosted workflow
checks remain required, and the review thread is resolved only after the fix is
published. The preceding head's 49 successful and two skipped checks do not
qualify this new candidate.


## Retained closeout history recovery — 17 December 2026

PR #505's fresh Conductor jobs failed for 14 original closeout ledger entries.
The workflow already used `fetch-depth: 0`; both named source branches had been
deleted, and their original commits were not ancestors of main. The missing
history remains available through the retained heads of merged PRs:

- [PR #29](https://github.com/edithatogo/kairos/pull/29), original branch
  `codex/kairos-hpc-parity-wave`, retained head
  `f4bc5eaf2b0f9096ed8427ab409ec14c8f670560` (13 ledger entries).
- [PR #193](https://github.com/edithatogo/kairos/pull/193), original branch
  `codex/kairos-implementation-programme`, retained head
  `3f6efb8bc5d4e7ec1c54872356e167bede53b1f9` (Track 47).

`conductor/retained-history.json` records those immutable head pins and every
original ledger SHA. The acquisition command explicitly fetches the PR refs,
checks their exact heads and every original commit's ancestry, then creates
only dedicated `refs/remotes/origin/conductor-history/` proof refs. It never
recreates deleted branch names. The existing closeout validator uses a verified
proof only when the original pushed ref is absent, and still independently
checks the original commit's ancestry. Unknown entries, changed pins, changed
ledger identities, missing history and unrelated commits fail closed.
`conductor/phase-closeout.yaml` remains byte-for-byte unchanged.

Validation on selected repository-local Python 3.15.2: ten real-Git regression
cases passed, including changed remote/local heads, missing history, unchanged
ledger bytes, multiline legacy SHA parsing, and a present but unrelated commit.
The live acquisition and read-only revalidation verified all 14 original ledger
entries against the two exact retained heads. Local PowerShell execution was
unavailable; the unchanged Linux/Windows hosted validation matrix must pass for
the final SHA before this CI repair is accepted. No track status is advanced.

For a fresh checkout, acquire and verify the historical proof before running
closeout validation:

```sh
python scripts/validation/validate_conductor_retained_history.py --fetch
pwsh -NoProfile -File scripts/validate_conductor_git_closeout.ps1
```

The website and bootstrap npm advisory gates remain separate open failures.
This history repair does not change dependency pins, security exceptions or
release acceptance requirements.

## Documentation renderer dependency maintenance — 19 December 2026

This bounded Track 13/41 maintenance leaf starts from reviewed PR #529 head
`b90d4c1f82444f8ee4c9ea0714ecfee5509b7406`. Receive it on the actual main commit
only after verifying that the received #529 tree matches this starting tree.
It does not advance a Conductor phase.

The docs-quality lock updates exactly two package records: DOMPurify 3.4.17 to
3.5.1 and ws 8.22.0 to 8.23.4. These current supported registry releases satisfy
Mermaid 12.2.0's `dompurify ^3.4.12`, ZenUML 3.50.1's `dompurify ^3.3.1`, and
Puppeteer Core 25.16.0's `ws ^8.22.0` ranges. Mermaid CLI 12.0.0, the existing
KaTeX 0.19.1 override, all parent/peer records, and the root manifest are unchanged.
The updated identities address [DOMPurify's high-severity advisory](https://github.com/advisories/GHSA-hrxw-jjj6-2g2j),
[its moderate-severity advisory](https://github.com/advisories/GHSA-qm7q-q8h9-jg8q),
and [the ws advisory](https://github.com/advisories/GHSA-37g9-w4hg-h9qr).

The existing runtime test now expects the installed DOMPurify 3.5.1 bundle. The
shared dependency contract checks the exact version, registry URL and integrity
of every DOMPurify and ws copy, including its existing stale/nested/tampered
negative fixtures. Separate website and binding pins and all six docs-workflow
input assertions remain intact. No workflow, policy, override or runtime-helper
change is required.

Local validation on Python 3.15.2, Node 24.24.0 and npm 11.21.3:

- Actual baseline docs-tool audit: two high-severity affected package records
  covering three advisory IDs; exit 1. Clean candidate installation and its
  moderate-level audit: zero vulnerabilities; exit 0.
- Both clean installs passed, and `npm ls` verified the installed Mermaid,
  ZenUML and Puppeteer dependency chains without a new override.
- Shared dependency/trigger contracts: 5/5 passed. Existing Mermaid runtime
  tests: 5/5 passed, including repeatable source-bundle provenance, an aliased
  output guard, bounded Zod behavior, and real browser SVG/MathML rendering.
- The installed Chrome Headless Shell 156.0.8078.47 rendered all 15 tracked
  Mermaid diagrams successfully. The runtime uses DOMPurify 3.5.1 and KaTeX
  0.19.1 with no external imports; the lock/runtime/browser hashes and raw
  command outputs are retained under `artifacts/issue57-docs-tools` and
  `artifacts/mermaid-runtime`.

Fresh final-head required GitHub checks and receiving evidence remain required.
Website and bootstrap sources stay byte-for-byte at this receiving baseline;
their existing advisory failures and the held PR #492 remain separate work.
Those failures can stop the current Docs/Docs Quality jobs before their Mermaid
step. This local qualification does not claim successful hosted docs pipelines,
a clean repository-wide audit, release readiness, or closure of
[repository-standards#57](https://github.com/edithatogo/repository-standards/issues/57).


## Issue #531 native reader qualification extension — 20 December 2026

The existing Arrow platform workflow now includes default-feature FFI tests on
Linux, macOS and Windows, alongside its unchanged native-data consumers, trusted
import boundary, durable publication, cohort, lint and clean-source checks. The
Linux job additionally retains fresh IPC/Parquet fixtures from the two existing
Rust integration tests and reads them with independent PyArrow and Python Polars
engines. No second workflow, allowed failure, advisory exception, coverage change
or protected-branch change is introduced.

The reader profile is isolated from application dependencies: selected regular
CPython 3.15.2, PyArrow 26.0.1, Polars 2.2.0 and its mandatory runtime-32 2.2.0
wheel. The complete Linux x86_64 lock in `tests/interop/requirements-linux.lock`
uses exact official wheel SHA-256 values and requires binary-only, hash-checked
installation. The existing repository runtime helper verifies the actual Python
version and checkout-local environment. Missing readers, changed versions,
missing fixtures and failed assertions stop the job; no skip or fallback applies.

The unmodified archived Track 51 PyArrow oracle fixes the original IPC goldens.
The bounded new reader adds independent Polars reads, typed empty IPC/Parquet,
distinct one-row/two-row IPC batches, null float/string values, Unicode, maximum
unsigned IDs, complete u128 tick limbs, metadata, Zstd Parquet and two durable
manifest parts. Native C Data release/lifetime and multi-batch tests remain the
separate Rust qualification; this file-reader profile does not claim Python
Polars C Data coverage.

The retained Linux artifact binds fixtures and reader results to the actual
checked-out Git commit/tree, PR head, both Rust lock hashes, reader source/lock,
actual toolchain versions and both producer executables identified by Cargo's
compiler-artifact output. Fresh private fixture directories refuse reuse. The
existing pinned artifact action retains source receipts, files and failure logs
with an always condition, without changing workflow write permissions.

Source `8a7f3e50df2c09806802037e356d6592a3792be4` had passing hosted native
Arrow jobs and independently read populated IPC files, but no retained fresh
Parquet fixture or complete reader-profile receipt. Local metadata/standalone
producer linking was terminated; these were not passes. This extension requires
new current-source hosted results, including default FFI and all thirteen file
cases, before the issue #531 native acceptance claim. Earlier results remain
historical evidence, and no Conductor track status or release state is advanced.

## Conflict observer on CI completion, 28 December 2026

The two path-filtered checks do not run for every pull request. Track 13
also listens for completed `ci-core` runs, which cover pull requests without
a path filter. This is a wakeup to read current mergeability. It provides
no authorization to modify a branch, accept a check or merge a PR.

The [manual rehearsal](https://github.com/edithatogo/kairos/actions/runs/51959453117)
passed on `9af12d3271b908d5d805b6f01eeeca84deff34a5`. The original routing edit
was unchanged after reconciling main at `2ee2a94293d8e6034b2affe2fd6a16d0b1389cf4`.
Check the receiving PR and confirm a named completion after integration.
Revert the added workflow name to restore the previous routing.

The [manual maintenance caller](https://github.com/edithatogo/repository-standards/blob/a5f4bb000798775117aa7d6b9354da4fbdaf5738/docs/local-agentic-maintenance-standard.md)
uses the same reviewed source for its workflow and tooling. Only the owner
can dispatch it from the public default branch. Start with a dry run.
The job runs the three existing Rust and binding CI classification checks
before and after editing. Compare the validated patch with the assignment.
Publishing a fresh branch requires both turning off dry run and opting in
to branch writing. Existing CI and merge requirements remain in force.
The caller has no release, merge or PR approval role.

The first PR failed the changelog check. The Unreleased entry covers both
the observer and the manual option. Check that the new PR revision passes
the native policy before integration. Revert the caller to retire it.

The second revision exposed the missing inventory entries, the permission
comment requirement and the old linter's inability to parse `cache-mode`.
Both inventories now include the new file. The workflow job runs the same
[Actionlint 1.17.1](https://github.com/kjanat/actionlint/releases/tag/v1.17.1)
as the standards tooling. It checks all workflows, including the observer
with cache access disabled and the manual caller with read-only access.
The caller and its tooling use [the bytecode fix](https://github.com/edithatogo/repository-standards/pull/723).
Run `node scripts/validation/validate-track13-metadata.mjs` to check the inventory.
