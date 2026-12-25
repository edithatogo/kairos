# Handoff

## Active Python entry-point qualification — 27 November 2026

The [current inventory](inventory.md#active-entry-points--27-november-2026)
and [evidence record](active-entrypoints-20261127.json) bind the runtime
routes to audited main `d11cc3bb` and the changed source files.
FAIR CI and `just dev-validate` select the checkout's Python 3.15.2. The
Track 36–40 validator verifies the interpreter before the Gym, offline
cloud and Kubernetes probes. An ambient Python stub passed the original
operator control. The revised control requires the exact terminal
invalid-parallelism diagnostic and rejects a different exception that quotes
the expected error.

On macOS ARM64, the handover environment and its child verified the
3.15.2 prefix. All 129 tracked Python files compiled. The locked archive
profile passed 285 tests. Notebook, session harness, operator, bootstrap,
security helper, benchmark and maturity selections passed 89 tests.
The four focused runtime and workflow policy tests passed. The exact pinned
Linux base image verified `/work/.venv` and the offline telemetry copy.
On GitHub, the pinned privacy action passed using its isolated 3.12.16
compatibility profile.

When main advanced to `7cd0b182`, the maturity-task catalogue changed.
Its current-main CLI check and all 14 catalogue tests passed in a separate
checkout-local 3.15.2 environment.

The FAIR checker assessed the frozen Kairos revision on 3.15.2 and
returned exit 1 with three of five criteria met. The assessment step remains
advisory.
The local `just` proof exercised its selected Python command. The entire
developer recipe requires `cargo llvm-cov` on this host. The PowerShell
proof exercised the three actual Python routes. The Rust commands in that
aggregate use Windows-native Cargo paths.

Independent Conductor review accepted the final runtime selection, terminal
diagnostic check and matching evidence hashes.

Chat `01a21056-b5b2-7591-9981-88554b9d38ec` owns this packet in the
standard Git worktree `/Volumes/PortableSSD/kairos-track105-entrypoints.nyIGfn/kairos` on
`codex/track105-entrypoint-qualification-20261127`. Raw receipts are at
`/Volumes/PortableSSD/kairos-track105-entrypoints.nyIGfn/evidence`. The main integrator owns protected integration
and current-main readback. Managed graph edges, accelerator evidence and
live HPC execution remain open or held under their existing dispositions.
Track 105 remains In Progress.

## Local package extras — 26 November 2026

The local extras check passed on macOS ARM64. Three clean CPython 3.15.2
environments each installed one declared extra from the built project wheels.
`uv 0.13.10` resolved the installs offline against binary wheels downloaded
with the hashes in the existing bootstrap and Gym locks. The tested wheels
were built from `c5be1e59`. The lockfiles, consumer tests and native queue
build inputs matched main at `200efc23`.

| Extra requested | Installed dependency readback | Existing consumer checks |
| --- | --- | --- |
| `kairo-ecs[arrow]` | PyArrow 26.0.0 | 4 Arrow tests passed |
| `kairo-gym[gymnasium]` | Gymnasium 1.4.0 | 3 native queue tests passed |
| `kairo-gym[pettingzoo]` | PettingZoo 1.24.3, with Gymnasium 1.4.0 as its dependency | 2 native queue tests passed |

All three probes verified the interpreter prefix, import paths, installed
versions and applicable dependency metadata. `uv pip check` and the strict
installed tree passed in each environment. The two queue profiles exercised
their upstream API checks and seeded replay using the Rust 1.99.1
`rl-queue` binary. Pytest 9.2.0 was added from the bootstrap lock after the
Arrow runtime dependency readback.

Chat `01a21056-b5b2-7591-9981-88554b9d38ec` owns this local evidence in
`/Users/doughnut/.codex/worktrees/kairos-ponytail-simplification/kairos`.
The first Arrow copy ran out of space on the internal disk. The successful
installs and consumers ran to exit zero in the isolated Git worktree at
`/Volumes/PortableSSD/kairos-ponytail-batch.vDfOUaPn/main-baseline`. The runs selected
`bindings/python/tests/test_arrow.py` with pytest and
`test_native_queue.py` with unittest's `gymnasium` and `pettingzoo`
selectors. The dependency readback, consumer logs and input digests are
listed in `/Volumes/PortableSSD/kairos-ponytail-batch.vDfOUaPn/evidence/python/results.sha256`, SHA-256
`568aa7f136e05fb053f7695534daca39c279ae5c22301111a5b2b8a602f57904`.

GitHub's managed transitive edges and extras still require provider evidence.
Track 105 remains In Progress.

## Installed lock and runtime readback — 25–26 November 2026

On main `6e908df`, [all four managed inventory jobs and native readback](https://github.com/edithatogo/kairos/actions/runs/45591282880)
and [binding CI](https://github.com/edithatogo/kairos/actions/runs/45591282570)
passed. The inventory verifies package presence; it still does not prove
resolved managed edges or extras.

The same four inventory jobs, trusted submit and native readback succeeded
again at `56c74b83` on 26 November.
[Exact hosted run](https://github.com/edithatogo/kairos/actions/runs/45808254074).
This is installed package presence, not a managed resolution graph.

The repository's native SPDX 2.3 export contained 98 PyPI entries, including
`jsonschema 4.26.0` and `referencing 0.37.0`, but no dependency relationship
between PyPI entries. The local archive tree includes that edge. The export
cannot qualify managed edges; this is not evidence about unexported internals.

On macOS ARM64, four fresh checkout-local CPython 3.15.2 environments
installed the bootstrap, archive, package and Gym locks with `uv 0.13.9`,
public binary wheels and `--require-hashes`. Their installed counts were
36, 5, 27 and 9. The corresponding maintained direct inputs matched each
installed version. Every environment verified its real prefix and an
interpreter subprocess; `uv pip check` and `uv pip tree --strict
--show-version-specifiers` passed. All 16 focused runtime and policy unittest
cases passed on 25 November. Startup cleanup did not retain those ignored
environment and log directories. Use the retained hosted runs for exact
current-main inventory evidence; the older local result is not a substitute
for managed edges or extras.

Chat `01a21056-b5b2-7591-9981-88554b9d38ec` owns this local readback in
`/Users/doughnut/.codex/worktrees/kairos-ponytail-simplification/kairos`,
limited to these four isolated lock profiles and the existing hosted runs.
No graph submission was repeated and no active environment was replaced.
Next: qualify managed transitive edges and applicable extras, and reconcile
the remaining active-entry-point and provider checks. Accelerator and live
HPC execution were not attempted. Track 105 remains In Progress.

## Python 3.15.2 handover and provider readback

Integration chat `01a1fd18-51c7-7963-a3cc-d262d54582ba` owns the active
Kairos checkout on `codex/python-frontier-qualification-20261125`. The
selected `.venv/bin/python` reported final 3.15.2 and the active checkout
prefix. A clean sibling environment installed the checksum-verified wheel
and exercised the matching C ABI first. The active environment then ran
the same scheduler and subprocess check after its process check was clear.
Both dispatched at tick seven, retained one cancellation and returned
the same interpreter prefix from the child process.

The registry and HPC release helpers now resolve the checkout-local
interpreter and verify it before work starts. The package dry run installs
the existing hash lock and builds without dependency isolation. Both
helpers reject a missing local environment even with Python on PATH.
Locked wheel and source archive creation, Twine and the HPC dry run passed.
Independent review verified the shared guard and the isolated Python
invocations.

Hosted Devbox passed fresh and repeat startup on `077721d`. The exact
main dependency inventory read back all 52 expected package identities.
That readback covers presence. The managed Gym job also used Python 3.15.2
and submitted four direct package records with empty dependency lists.
Its Gym inputs match current main. Fresh managed resolution for the other
Python surfaces, transitive edges and extras remains open. Codecov reported
a successful upload and patch status. GitHub still lacked a project status.
[Devbox run](https://github.com/edithatogo/kairos/actions/runs/45479567466) ·
[Inventory run](https://github.com/edithatogo/kairos/actions/runs/45475266490) ·
[Gym graph job](https://github.com/edithatogo/kairos/actions/runs/45026899759).

The Cloud/HPC smoke can be dispatched directly for fresh container
evidence on a selected ref. GCP array rendering passed its fictional
subprocess checks. Live Batch submission remains unqualified. The two
local notebook receipts cover their exact 3.15.2 kernels. Colab's
published managed profiles use their own interpreter and dependency
versions. The accelerator notebooks still need a qualified provider
kernel, dependencies and device run.
[Cloud/HPC checks](https://github.com/edithatogo/kairos/actions/workflows/cloud-smoke.yml) ·
[Managed runtime catalogue](https://research.google.com/colaboratory/runtime-version-faq.html) ·
[Source and runtime receipts](runtime-handover-20261125.json).

## Local notebook kernels — 23 November 2026

Integration chat `01a1fd18-51c7-7963-a3cc-d262d54582ba` owns the two local
notebooks and the shared runtime check in the Kairos closeout worktree on
`codex/track105-local-jupyter-20261123`. Both notebooks verify the running
kernel version and checkout-local `.venv` prefix before executing their
examples.

In `/Volumes/PortableSSD/kairos-notebook-runtime.kWkNqe`, CPython 3.15.2,
ipykernel 7.4.0 and nbclient 0.11.0 ran the notebooks over local IPC from
the `notebooks` directory. A second actual 3.15.2 kernel with a different
prefix failed the first code cell in each notebook. Then all six code cells
passed using the selected kernel. The scheduler loaded the installed
wheel and C ABI library from [run 45051171243](https://github.com/edithatogo/kairos/actions/runs/45051171243).
The benchmark notebook read the committed sample fixtures.

The scratch execution command was
`.venv/bin/python check_notebooks.py "$PWD"` with `JUPYTER_PATH` pointing
at the isolated kernelspec directory and `KAIRO_ECS_FFI_LIBRARY` at the
matching installed library. Exit 0. The execution receipt SHA-256 is
`0d52469ca4de3ecd99ea387a82744a58a095c048a4e74725ed2467cfff40b02e`.
The retained dependency list SHA-256 is
`73c9193e6aca7a9cf948f3734469be9277ca31c1e998315ea24c2a7e25450126`.
Independent review matched the helper and notebook source bytes to the
tested copies and verified both executed notebook hashes and early
prefix rejection.
The executed notebook logs retain the pre-existing nbformat cell-ID warning.
Colab-managed accelerator kernels and the wider Track 105 inventory remain open.

## Qualified runtime pin repair — 29 October 2026

Integration chat `01a18344-cfb8-7711-8c38-fef1052b9fcf` owns this bounded
repair in `/Users/doughnut/.codex/worktrees/kairos-track107-reconcile/kairos`,
branch `codex/pr332-runtime-pin-repair-20261029`, based on PR #332 head
`51e4b1601baf728ef7ba5ca7c90ded891d666323`. Scope is the Python inputs in
`.github/workflows/` and this note; no native objects, authentication, other
environments or runtime promotion are involved. Earlier assignments remain
history. Next operation is focused runtime/workflow validation and an ordinary
source commit to the existing PR branch.

Renovate's grouped action update also changed Python inputs to 3.15.2 without
updating the repository's qualified 3.15.1 bootstrap, locks and consumers.
Hosted archive inventory, Windows Conductor and macOS session-guard jobs failed
at the explicit bootstrap version check. These inputs now retain the existing
qualified 3.15.1 profile; action updates remain. Promoting the newer 3.15.2 patch
requires isolated qualification and coordinated alignment of the active guards,
locks and consumers. No environment was replaced and no gate was relaxed.

The same packet aligns the two existing exact action-pin assertions in
`scripts/validation/validate-track13-metadata.mjs` and
`scripts/validation/validate-publication-readiness.mjs`. GitHub readback confirms
taiki-e/install-action v2.88.0 resolves to `86f7a0ffb25f40114606501a311ebcfaf882ea32`,
rust-cache v2.9.3 to `d1527c8f67ef9af357290475d4af4b0fab8f12e0`, and the PyPI
publisher update `7245906fb61fa33a13554f9d5fb856fe61758086` is the upstream
certifi/sigstore dependency update. Exact pins, the main-only publication job,
protected publication environment and all other policy checks remain enforced.

Focused local validation passed with repo-local Python 3.15.1: nine local runtime
tests and three runtime-policy tests. Actionlint, Track 13 metadata validation,
publication-readiness validation and Conductor phase gates passed; whitespace
checks passed. Hosted checks must verify the corrected inputs before merge.

Hosted follow-through also found an outdated offline cloud CLI assertion and a
missing changelog entry for the release-workflow updates. The cloud validator
now recognizes the existing typed `Commands::Run`, `Checkpoint` and `Resume`
dispatch instead of the removed string-match implementation. The CLI and
provider behavior are unchanged. The required changelog records the CI/release
maintenance; its policy remains enforced.

Local follow-through passed `cloud/validate_cloud_hpc.py` on repo-local Python
3.15.1 and all five `kairo-ecs-cli` process tests on Rust 1.99.1, including real
run/checkpoint/resume JSON results with quoted paths. Cached build output is in
`/Volumes/PortableSSD/codex-builds/kairos-arrow-publication-20261029`.

## Current policy and successor evidence — 24 October 2026

The human's revised dependency policy prefers latest suitable versions and permits
necessary alternates with concrete reason/scope and actual qualification, without
further permission. It supersedes earlier no-alternate instructions in the dated
entries below; those entries remain historical evidence. The accepted default
3.15.1 guards, locks, containers and environments remain intact. No alternate
profile is adopted merely to apply this policy.

PRs #297/#301/#302 integrated the accepted runtime and tooling repairs. Native
inventory accepted/read back all 51 expected packages; this proves package presence,
not graph edges/extras. Both certifi alerts #98/#99 are now natively fixed at
2026-10-23T18:20:14Z (24 October in Brisbane), without dismissal or rerun.
Authenticated Codecov configuration now identifies project coverage, flags and
components as "Available with Pro Plan" despite GitHub PUBLIC visibility. The
processed report and rust-core flag exist, and the effective YAML requests project
status. See [native readback](codecov-entitlement-readback.json). This is a provider
entitlement/reporting restriction, not evidence for changing coverage thresholds
or repeating uploads. No purchase, permission change or external support message
is authorised by this receipt; genuine project status remains an open gate.

Provider quality follow-through and this policy update remain separately scoped;
no Polars/FMI source, engine pin or other-owner environment is transferred.

## Documentation dependency gate repair — 24 October 2026

PR #303 exposed new upstream advisories at the hosted audit gate. Zod
GHSA-mrhx-c7xc-m3w5 affects both documentation locks; the website audit also
reports Undici GHSA-4qv8-2p9j-2685, GHSA-f72v-6w45-q472 and
GHSA-xjj6-f33q-929c. The candidate updates Zod to 4.6.7 and Undici to 8.12.3.
Mermaid CLI remains 11.17.0; its supported Puppeteer 25.16.0 peer chain supplies
Chromium BiDi with Zod 4 support, avoiding a forced major-version override on the
old Zod 3 consumer. Other dependency pins remain unchanged except that supported
browser chain. Both candidate npm audits report zero vulnerabilities; five
pin/integrity regression tests pass. Installed renderer/build qualification now passes: five Mermaid/runtime tests,
old Zod negative control, site build and quality checks. See
[local receipt](docs-advisory-qualification.json). Hosted qualification and native
alert closure remain required before acceptance. The first fresh CI run caught
the exact website-lock binding and a separate bootstrap Undici copy; both are
now repaired with [targeted follow-through evidence](docs-advisory-ci-followthrough.json).
The real private npm tree passes its strict zero-vulnerability gate, with exact
source/CLI/Node hashes retained and no legacy exception expansion. The dependency
identity control also rebinds to the exact new lock hash; the private HCS archive,
payload hashes, identity match and two-advisory correction remain unchanged. All
five identity tests pass, including wrong package/path/version/severity/advisory,
source drift and later-page high findings. No generic advisory exemption is added. The LLMS renderer
lock/graph oracle is also requalified: an independent before/after comparison
proves only Zod/Undici version, registry URL and integrity records changed, and
reproduces the old normalized graph hash before updating its expected hashes.
All four renderer contract tests pass; forbidden-package and renderer semantics
checks remain intact. This repair does not alter
Polars, engine pins or simulation behaviour.

## Historical execution entries

## Current state

Track registered to reconcile and finish existing candidate work; no phase accepted. The [dated qualification snapshot](prior-qualification.md) and [hash manifest](prior-evidence.json) preserve prior work. Kairos catalogue PR #295 is already merged independently. The active conversation goal is armed and covers full migration, not just this registration.

## Next step

Verify inventory and candidate equivalence against current main, then adopt qualified changes under fresh exact-path claims. Do not rerun unchanged expensive qualification solely for tracking. Do not advance the CareOps Kairos pin.

## Evidence boundary

Candidate local success is not current-head, hosted, main or environment-handover acceptance. Record actual blockers and preserve existing implementation owners. No emails or native service changes.

## Follow-up issues

Reconcile the retained candidate, remaining platform/native checks and current
implementation-ledger/Track 52 metadata failures without changing unrelated
acceptance records. Complete real current-main and terminal-environment proof.

## Integration notes

This registration is local planning; runtime integration remains pending. Use
required PR/checks, preserve the catalogue repair and keep the existing
Polars/FMI branches and CareOps runtime pin untouched.

## Phase closeout evidence

Every phase must record `$conductor-review`, accepted fixes, rejected or
cross-owner work, exact command/cwd/toolchain/input/output hashes and exit
statuses, commit SHA, pushed ref and next-phase decision. No phase is closed by
this registration. Run
`pwsh -NoProfile -File scripts/validate_conductor_git_closeout.ps1 -RequireCleanWorkingTree`
after the applicable source is committed; retain any pre-existing ledger failure
as unresolved rather than accepting it silently.

## Registration review

Planning-only registration passes phase, DAG, no-skip and whitespace checks. See [exact-command receipt](registration-evidence/receipt.json). Previous qualification remains retained evidence, not current-main runtime acceptance.

## Candidate reconciliation

The original toolchain worktree remains byte-for-byte preserved. Its saved patch applied cleanly to the current-main-based branch; 63 changed source files match the qualified candidate exactly. Only `conductor/quality-gates.md` also contains the already merged catalogue repair. Three Python policy cases, unchanged no-skip catalogue validation and whitespace pass. See [reconciliation receipt](candidate-reconciliation/receipt.json). Earlier native/binding/security qualification remains retained with its original scope; repo-local workflow binding and current-main hosted/platform/handover proof remain open. No Polars/FMI/GPU/MPI implementation files or CareOps pin changed.

Raw prior logs retain original tool-emitted whitespace and their hashes; the source whitespace check explicitly excludes only `conductor/toolchain-qualification-20261023/*.log`. The first all-file whitespace check reported those raw-output lines; the logs were preserved rather than rewritten.

## Local runtime binding and focused testing

Python workflow jobs verify repository-local `.venv` version/prefix after checkout, then export its path for later commands and subprocesses. The trusted archive preflight creates an isolated verified local interpreter before validating pins, preserves validation before producer API access, and recreates the environment after checkout cleanup. Guard tests execute that preflight without source/API access. Existing environments are never replaced. Shell-only binding aggregation no longer installs an unused Python. Eight runtime cases plus 27 archive/mainline/security workflow cases and actionlint pass; see [local receipt](local-runtime-evidence/receipt.json). Latest hash-locked bootstrap dependencies install on explicit local 3.15.1.

AGENTS/workflow preserve focused native selectors, per-worktree pytest cache semantics and full milestone gates. pytest-difftest 0.3.0 remains blocked by the reported PyO3 3.14 support ceiling; no repeated failed build, downgrade or bypass. Retries default to zero. Original native qualification is retained, while hosted/current-main/required-platform/handover proof remains open.

## Active default cleanup

Track 105 now reports In Progress consistently. Active website/template/release checklist claims require Python 3.15.1; dated receipt evidence stays intact. The unused pre-tomllib developer parser fallback is removed, and the actual packaging helper resolves all 27 real workspace manifests on 3.15.1. The unrelated existing archive manifest tests (2) also pass; they are not claimed as coverage of this helper. POSIX venv creation uses supported symlinks, preserving the canonical executable provenance expected by the existing Syft validator; Windows retains copied launchers. Eight runtime cases and phase/DAG checks pass. See [active-default evidence](active-default-evidence/receipt.json).

## Container and platform wiring

Docker creates `/work/.venv`, verifies exact Python/prefix and selects it for the telemetry plugin. Devcontainer, devbox and bootstraps use the common version/prefix guard. Hosted session jobs run the focused refusal suite on Linux/macOS; Conductor jobs now probe the real environment on Windows/Linux; the existing Docker build lane additionally probes actual container version/prefix. No local container/Windows execution is claimed. Eight guard cases, actionlint and shell syntax pass. The cloud static validator exposes a stale bare-Alpine-image assertion; it must be updated/tested before PR. See [platform wiring receipt](platform-wiring-evidence/receipt.json).

## Container contract correction and active inventory

The static cloud validator now requires the exact digest-pinned Python 3.15.1 runtime image and local `/work/.venv` contract, instead of the obsolete bare-Alpine assertion. Negative fixtures reject an old image, missing venv creation and wrong runtime PATH. The actual cloud validator and nine focused runtime/container cases pass. Root `.venv` is ignored explicitly, and a fresh Git fixture proves guard creation leaves tracked source clean. See [cloud correction receipt](cloud-validator-evidence/receipt.json) and [active-use inventory](inventory.md). Hosted/main/platform/handover proof remains open.

## Prepublication source-digest review

The new-commit gitleaks scan identified one source fingerprint in the runtime receipt: the recorded SHA256 of the public secret-scan workflow. It was recomputed against its recorded Git commit and matches. Only the exact historical finding is recorded, with no rule/path-wide exception. The current receipt retains identical path/hash data as explicit records, so a future squash does not repeat the credential-like key layout. The rescanned new branch history passes; see [security receipt](prepublication-security/receipt.json). Hosted full security remains required.

## Actual main handover and remaining provider/CI work — 2026-10-24

PR #297 merged normally as `14c100168a87dcaa02d13ca2967af69a959a76cd` after every actual final-head check passed. One stalled R setup was canceled after its retained log showed slow Ubuntu mirror downloads; exactly that read-only setup job passed one bounded retry. The clean primary main was fast-forwarded with the identical reviewed tree, a fresh repo-local final3.15.1 environment was created without replacement, and9runtime/3policy/21binding cases plus metadata/devcontainer/clean-ledger checks passed. The first mistyped runtime selector matched zero tests and was explicitly credited as no proof before the exact files ran.

Main-only checks exposed the publishing docs evidence omission and12Scorecard dependency advisories. The candidate corrects the publishing workflow, adds non-publishing PR qualification, updates the active binding/template/docs-tool dependencies and retains strict gates. [Main repair evidence](main-ci-repair.json) records first findings; [renderer evidence](mermaid-runtime-evidence.json) proves that metadata overrides alone were insufficient, then qualifies the actual patched public-core runtime with4controls and all15tracked diagrams. The existing locked esbuild is reused; no new bundler dependency or third-party source fork. Retire the thin preparation after an upstream prebundle is actually qualified.

The hosted Dependabot graph updater explicitly rejects Python>=3.15.1,<3.16 (only3.10–3.14 supported). No downgrade or feature disabling is accepted. A separate [source-bound inventory caller](dependency-inventory-evidence.json) reuses the independently qualified shared adapter at MAIN`cb62ad8`, installs all4existing locks on3.15.1, preserves privacy, and isolates trusted-main submission from read-only verification. All local caller/provenance/negative controls pass. This is package inventory, not graph/extras evidence, and no API submission has been claimed. Accepted native responses, async graph package readback, final-head/main checks and remaining provider status still gate this Kairos track.

CareOps Sim independently accepted its own runtime at main`43ea690` through PRs178/179; its engine pin and domain acceptance remain separate. Polars/FMI/private source and environments remain preserved. This Kairos track remains In Progress; neither the goal nor full migration is marked complete while provider/main acceptance remains open.

## Current handoff structure — 29 October 2026

## Summary

Python runtime qualification and CI guard alignment.

## Files changed

Runtime guards, CI workflows and packaging helpers; detailed historical packets follow.

## Contracts consumed

Selected Python profile, hash-locked dependencies and repository-local prefix contract.

## Contracts changed

The current frontier selects Python 3.15.2; prior receipts retain their original versions.

## Tests added

Runtime/prefix negative controls, packaging and workflow contracts.

## Known risks

Hosted/platform acceptance remains distinct from local qualification.

## Runtime review — 1 November 2026

Chat `01a19600-0a41-7ca2-9e4b-e27d7339c8e7`, managed worktree
`/Users/doughnut/.codex/worktrees/track105-qualification/kairos`, branch
`codex/track105-qualification-review`, reviewed main `339aba1`. Scope is
the track documents, current website Python version labels and CodeMeta
template. Native scope was read-only hosted job inspection.

- [Binding CI](https://github.com/edithatogo/kairos/actions/runs/40931375480)
  verified the local prefix and executed binding, archive and Gymnasium checks.
- [Inventory](https://github.com/edithatogo/kairos/actions/runs/40931375522)
  qualified all four locked profiles, submitted them on trusted main and
  verified native package presence. Dependency edges and extras are outside its oracle.
- [Conductor](https://github.com/edithatogo/kairos/actions/runs/40931375510)
  verified the repo-local runtime on Ubuntu and Windows.
- [Cloud smoke](https://github.com/edithatogo/kairos/actions/runs/40862174452)
  built the image and verified its actual interpreter/prefix at merged
  `4134a37`. That run predates the reviewed main revision.
- Devbox still requests 3.15.1 before invoking the 3.15.2 guard.
  The toolchain qualification worktree has overlapping uncommitted Devbox,
  supply-chain and workflow edits. Its owner should reconcile the hook against
  the repo's selected .python-version and qualify clean-shell startup with the
  actual runtime and prefix. Preserve existing consumers through handover.
  The historical Syft qualification instructions also need an owner review
  before use as current execution instructions.

Next operation is integrator review of the scoped commit and owner resolution
of the bootstrap overlap. Track 105 remains in progress.

### Open gates after review

The platform gate stays open for current-revision container execution. The
Docker directory, .dockerignore, .python-version and cloud-smoke workflow had
identical tracked contents at 4134a37 and 339aba1. The earlier run supplies
baseline evidence only. The toolchain qualification lane on
`codex/toolchain-qualification-20261023` owns the overlapping Devbox edit.
Before accepting clean-shell startup, that lane must reconcile the hook with
.python-version and demonstrate the selected interpreter and prefix from an
absent environment. This evidence reconciliation closes neither open gate.

## Devbox startup reconciliation — 1 November 2026

The integrator compared the toolchain qualification worktree's uncommitted
Devbox edit with main. Its uv selection is already integrated. Its 3.15.1
literal is superseded by the selected .python-version profile. The isolated
integration changes only the creation command to read that profile, retaining
the existing environment and version/prefix guard.

A clean env -i bash --noprofile --norc shell with an absent .venv created
CPython 3.15.2 and scripts/python_runtime.py verified executable and prefix
/private/tmp/kairos105.ActDH3/.venv. Devbox itself is unavailable locally,
so this proves the Python initialization commands. Full Devbox/Nix startup
still requires a suitable host. The toolchain worktree remains privately owned.

Review checked quoting, profile consistency, existing-environment preservation
and the actual runtime guard. Current container execution is pending hosted
cloud-smoke. Local Docker is unavailable in PATH or the standard app locations.

## Native Devbox and container qualification — 1 November 2026

Devbox 0.19.0 on hosted Ubuntu passed native startup in run 41312008022:
absent .venv creation, Python 3.15.2 with repository-local executable/prefix,
then repeat startup preserving that environment. The host must provision
the selected interpreter: Nix's uv could not download 3.15.2 by itself.
The workflow uses setup-python 3.15.2 for that prerequisite. Review fixed
JSON quoting, portable POSIX activation and the hosted guard requirement.
The downloaded Devbox archive is pinned to its published SHA-256.

Cloud/HPC run 41310735617 built the current Dockerfile, executed the actual
container interpreter and verified Python 3.15.2 and /work/.venv, followed
by CLI smoke. Subsequent current-head runs retain those gates.

Coverage readback identified process.rs lines 161,162,195,214, all MPI TCP
EOF/truncated-frame paths. The new complete-barrier-plus-truncated-frame
regression passed locally with the locked all-feature MPI library selector.
It asserts delivery of the preceding complete frame and absence of events.
Hosted full-workspace coverage remains the acceptance oracle.
Track-wide inventory and environment handover gates remain governed by the
existing plan; these native startup receipts supersede their pending entries.

## Runtime reconciliation and qualification candidate — 3 November 2026

The current integrator chat `01a19bed-7060-7910-af22-38cb31f51446` owns the
initially clean isolated worktree
`/Users/doughnut/.codex/worktrees/kairos-track105-closeout/kairos`, branch
`codex/track105-closeout-20261103`, starting at main `0f5da40`. Scope is Track 105
records and narrowly reviewed runtime guidance/qualification triggers; no native
service, credential, other checkout, existing environment or downstream pin is
changed. The [bounded inventory](runtime-inventory-20261103.md) distinguishes
current-main proof from older Devbox/container evidence and records the 68-test
local receipt. The other toolchain checkout has no observed open process and is
preserved, including all uncommitted work.

Independent runtime review identified stale current Python 3.15.1 instructions
in the Syft runbook. The reviewed fix uses the verified repo-local 3.15.2
interpreter and preserves historical evidence; review found no remaining issue
in that bounded correction. Review also accepted the Cloud/HPC evidence note
and the read-only manual Devbox trigger without weakening their runtime checks.
The local phase/DAG/no-skip validators passed. The selected `.venv` was newly
created in this worktree, verified at 3.15.2 and has not replaced another owner’s
environment. Other consumers have not been declared terminal or handed over.

Independent inventory review found additional open entry points: the GCP array
submitter and release scripts use ambient Python when called directly, and five
executable notebooks lack actual selected-kernel qualification. Their owner
handoffs and execution profiles remain open; no GCP submission or publishing
command was run. The notebook documentation also overstates cell execution by
the current structural validator. The detailed inventory records these gaps.

Next: require actual PR-head Cloud/HPC and Devbox runs, full applicable checks,
review and protected merge; then inspect exact-main runs and resolve the named
entry points, notebook and consumer/environment handover before completion.
Track 105 remains In Progress.

### GCP array renderer bounded ownership

The integrator chat above claims `cloud/gcp/submit-experiment.sh` and
`tests/test_local_python_runtime.py` in this worktree for local-runtime selection
and fictional subprocess tests. A worktree-wide status scan found no dirty
copies of the submitter and the shared lease store had no competing claim. No
live provider object, credential, job or submission is in scope. Next operation
is a fail-closed local interpreter guard and local tests with an isolated fake
`gcloud` executable; no live submit is authorized.

The GCP array renderer correction is bounded to interpreter selection and
private temporary-file lifecycle. It verifies the existing repo-local profile
before rendering, installs cleanup before parsing, and never falls back to an
ambient interpreter. Focused tests use only a fake `gcloud` executable and cover
missing and symlinked environments, successful rendering, malformed input and
temporary-file cleanup. The initial failing run exposed an additional portability
problem: the old `mktemp` template placed a suffix after the random characters;
the revised private-directory template works on the tested macOS host while
retaining a JSON extension. These tests cover POSIX `.venv/bin/python` hosts;
Windows Git Bash submission is not qualified. Actual GCP submission remains
unexecuted and unclaimed.

The integrator also claims `docs/tutorials/notebooks.md` in this worktree to
correct its validator and runtime-scope description. No other checkout reported
a dirty copy. The scope is documentation only; it neither executes notebooks
nor installs or promotes a Jupyter kernel or provider dependency.

An isolated follow-up executed the two local tutorials with a repo-local 3.15.2
Jupyter kernel, preserving the executed notebooks and tool-version receipt.
This is exploratory source/runtime evidence, not a locked Jupyter dependency
profile, a handover of the user's existing kernel, or Colab accelerator proof.
See the runtime inventory for its warnings, hashes and exact source revision.

The [runtime inventory](runtime-inventory-20261103.md#colab-runtime-attempts--3-november-2026)
records exploratory Colab attempts, private log hashes and the distinction
between a successful isolated CPU kernel probe and the unqualified accelerator
notebooks. No GPU/TPU acceptance follows from those attempts.
