# Track 70 handoff: Polars-native data processing and standard interchange

## Polars 0.55.2 qualification — 29 October 2026

The user explicitly requested upgrade and qualification against Rust Polars
0.55.2. Integration chat `01a18344-cfb8-7711-8c38-fef1052b9fcf` owns the
Arrow manifest/source, Cargo.lock and this track's qualification records in
`/Volumes/PortableSSD/codex-worktrees/kairos-arrow-publication-repair-20261029`.
Both direct Polars dependencies now select exactly 0.55.2. A fresh isolated
build target is `/Volumes/PortableSSD/codex-builds/kairos-polars0552-20261029`.
Next: compile/API adaptation, focused Arrow/IPC/publication tests, package and
dependency policy qualification, then platform checks. No native objects,
authentication, downstream pin or upstream publication is in scope. Earlier
accepted-version evidence remains historical; this candidate is not qualified
merely because dependency resolution succeeds.

The adapted library compiles on macOS ARM64/Rust 1.99.1. All 65 selected tests
pass: 21 library, 7 native table/IPC, 19 durability, 13 protected publication and
5 tempfile tests. DataFrame construction now supplies the explicit row count;
column access follows the renamed Polars API. Cargo-deny advisory/licence/source
checks pass, but cargo-audit fails with five vulnerabilities: the three existing
zstd findings plus two quick-xml 0.39.4 findings introduced through object_store
0.13.2 (which requires quick-xml 0.39; fixes begin at 0.41). No security waiver,
upstream patch promotion or complete qualification claim is made. Raw local logs
are `/tmp/kairos-polars0552-{check,tests,audit,deny,clippy,package}.log`; build
cache is the isolated target above. Hosted platform and extracted-package proof
remain required, and the candidate must remain draft while the audit fails.

## Protected-root implementation checkpoint — 29 October 2026

The existing integration chat `01a18344-cfb8-7711-8c38-fef1052b9fcf` continues in
the same Arrow repair worktree and branch. The user explicitly selected enforced
protected output roots. Scope now includes both publication implementations,
`RunOutput` resume/read/complete, and the isolated native permission helper
`crates/kairo-ecs-fs-guard`. No tenant objects or authentication are involved.
Earlier assignments below remain history. Next operation is platform and package
qualification of this frozen source, followed by hosted checks when safe.

Local commit `f50e57a` introduced the guard and the first publisher integration.
Commit `df964be` applies the same boundary to `RunOutput`, opens runs
relative to held roots, uses no-clobber staged publication, holds reader handles,
and preserves resume after abandoned staging files. The ADR in this track
records the approved behavior change, accepted filesystem profiles and limits.

A read-only independent review identified Windows file-only inherited ACL grants,
ambient reacquisition in `RunOutput`, and deterministic staging-name collisions
on resume. The candidate addresses all three; Windows runtime verification is
still required. macOS aarch64 Rust 1.99.1 focused verification passed 7 native
table/IPC tests, 19 durability tests, 13 durable-publication tests and 2 native
guard tests. Focused Clippy with warnings denied passed. These are local results,
not hosted acceptance or a declaration that the security finding is closed.

Draft PR `https://github.com/edithatogo/kairos/pull/338` carries the Arrow lane.
Commit `94a8834` adds the Linux/macOS/Windows runtime qualification workflow.
Read-only integration preflight against main `534c9bd` found clean source and
target worktrees, no dirty-path overlaps, no staged deletions and no warnings.
The first package-inventory validation identified the new helper missing from
the release manifest; its registration is included in this follow-up. All three
Rust source archives (types, guard, Arrow) were produced without verification;
that establishes archive creation, not full consumer or security qualification.

Hosted run `40808879819` passed the macOS platform job. Windows passed its native
guard and Arrow runtime/unit steps, then failed a Clippy test-module placement
rule. Linux identified that capability `open_dir_nofollow` yields lookup-only
`O_PATH` descriptors, which cannot be synced. The follow-up opens real readable
Unix directory handles without following symlinks, while preserving Windows'
directory-handle behavior, and adds a directory-sync regression test. Test modules
are moved after production items for the Windows lint. Local macOS focused
durability/publication tests and the four path/sync tests pass; focused Clippy
passes. Hosted reruns are still required for these corrections.

The Linux VM's default umask also exposed group-writable test fixture roots.
The policy correctly rejected them; fixtures and the benchmark now request
private roots explicitly without changing a process-global umask. On macOS, all
58 selected Arrow unit/durability/publication/tempfile tests pass under a child
shell umask of `0002`, and focused Clippy passes. The Linux run uses one Cargo
build job after parallel test linking hit the VM memory limit; first-failure
logs are retained rather than treated as a transient test retry.

Separate native checks demonstrate that a Linux second identity cannot write
through a masked ACL, while an effective write grant is rejected by the guard.
A macOS ACL-denied security query returns a guard error rather than acceptance
of an apparently absent ACL. These are synthetic local fixtures, with retained
source and raw logs in the Codex Security standalone artifact collection.

An isolated Linux aarch64 qualification VM now runs at
`LIMA_HOME=/Volumes/PortableSSD/kairos-lima`, instance `kairos-guard`. Its fresh
Ubuntu minimal image matched the official SHA256
`6e971c7935c62c8ea7796b085e4ea038e2301a067f8c853e154133f8df192c85`.
Its tools and task directory are separate from the stopped CareOps VM. The
earlier attempt to start that VM failed downloading container tooling into the
full system cache; no guest operation was started there.

The zstd package blocker remains: workspace-only patches do not propagate into
the packaged consumer, and a feature-split experiment still retained vulnerable
optional versions in the regenerated lockfile. No audit ignore, exception or
release/merge claim is introduced. Full security, package, platform and PR gates
must pass before merge and pruning.

## Publication repair assignment — 29 October 2026

The user assigned integration chat `01a18344-cfb8-7711-8c38-fef1052b9fcf` the
bounded Arrow publication repair. Its isolated standard Git worktree is
`/Volumes/PortableSSD/codex-worktrees/kairos-arrow-publication-repair-20261029`.
The registry names Arrow, FFI and interoperability roles; no live Arrow-path
lease or Arrow-owner worktree was identified. This assignment covers the
durable Polars manifest, writer/reader, shared atomic-write sync and focused
tests. FFI, bindings, native objects, dependency promotion and CareOps pin
ownership remain separate. Next: repair and focused tests, then compatibility
and security review and hosted checks. Earlier assignments remain historical.

The isolated candidate uses Serde for the manifest, exclusively creates run
directories, checks manifest names and totals, and propagates Unix directory
sync failures. A baseline run of the focused test file at `534c9bd` had four
passes and three new failures; after the changes, the publication, Track 94
atomic-write and Track 70 durability test files passed 27 tests with Rust
1.99.1 and `--locked --features polars-native`. Focused Clippy and rustfmt
also passed. Build artifacts are in
`/Volumes/PortableSSD/codex-builds/kairos-arrow-publication-20261029`.
The portable follow-up candidate uses capability-based directory-relative,
no-follow opens via cap-primitives and cap-fs-ext 4.0.3, replacing the initial
Unix-only rustix approach. The deterministic directory-replacement and symlink
test passes on macOS; Windows execution is unverified. The new dependency graph
adds 22 locked packages, including target-specific packages, and its licence
and source checks pass after fetching all targets. Directory fsync is Unix-only,
and an error after rename may leave an already-published file visible. Writer
path handling under a hostile concurrent filesystem actor remains unqualified.
Independent security and compatibility review, cross-platform execution,
security audit, `just ci`, hosted checks and consumer acceptance remain open.

An independent synthetic readback of the separate zstd 0.14.3 workspace
qualification candidate found an additional contract gap. On 29 October 2026,
PyArrow 26.0.0 read its Parquet output with ZSTD columns and its Arrow IPC file
output, with equal logical rows and full-width tick limbs. PyArrow's IPC stream
reader rejected the output: `write_ipc_stream` currently uses Polars `IpcWriter`
and emits the IPC file format. Parquet strings and IPC strings also had
different physical Arrow types. Inputs, outputs, Rust producer and lock are in
`/Volumes/PortableSSD/codex-builds/kairos-zstd-independent-reader`; parquet
SHA-256 `17e474f2479b881860c2d1fe4c453dcac40b1ad080a08e0d86aff4b4fb5a64ad`,
IPC SHA-256 `76fd7129f6f68d7c4a57b2599fdc74e71dd9eadbb21cbff26803f29578a8d538`.
The apparent stream behavior and file/stream migration require contract and
consumer review; no independent stream interoperability is claimed.

An IPC repair candidate enables Polars `ipc_streaming` and changes the two
stream-named APIs to use the stream reader/writer. Previously produced IPC
files remain unchanged and can be opened explicitly with `read_ipc_file`.
This is a behavior change for callers that used the old stream-named APIs for
files; consumer migration and compatibility review are required before merge.
At base `8e385c6` with the IPC candidate, the seven focused Rust native-table
tests pass locally, including the stream marker and old-file reader. On macOS
ARM64 with repo-local Python 3.15.1 and PyArrow 26.0.0, an independently built
synthetic producer's output was read with `pyarrow.ipc.open_stream`; its one
logical row matched Parquet, including tick limbs 1:1. The stream SHA-256 is
`d0b3c5add601febbd4fc85ac7ff37b646ec5c7ba601fa96011d8f782e46d1297` and the
producer and output are retained in
`/Volumes/PortableSSD/codex-builds/kairos-ipc-independent-reader`. This is one
synthetic case, not cross-platform, hosted or downstream acceptance.

## zstd upstream and package readback — 29 October 2026

The workspace-only qualification candidate is retained in
`/Volumes/PortableSSD/codex-worktrees/kairos-zstd-compat-qualification-20261029`.
Its locally patched Arrow and Parquet crates resolve `zstd-safe 8.2.0` and
passed the recorded focused tests and cached advisory, source and licence
checks. It is not a distributable remediation: packaging `kairo-ecs-types`
and `kairo-ecs-arrow` together with `--offline --no-verify` succeeded, but the
actual Arrow archive's lockfile resolves registry `zstd 0.13.3` and
`zstd-safe 7.3.0`. The archive and exact receipt are retained at
`/Volumes/PortableSSD/codex-builds/kairos-zstd-package-qualification-20261029`.

Upstream Polars [commit e81e8cd](https://github.com/pola-rs/polars/commit/e81e8cd9068e0b8eae4c2b50f99058df33407dcc)
updated its development tree to the zstd 0.14 line. At readback, crates.io's
latest `polars-parquet 0.55.2` still declares zstd 0.13. The next supported
published version needs actual Arrow and Parquet dependency-tree, package,
independent reader, security, platform and consumer qualification; the
upstream commit or local workspace patch alone does not satisfy those gates.

## Local workspace validation — 29 October 2026

At `262e24300a5a5efabf52417781f3c5be37ace9eb` in the Arrow repair worktree,
`CARGO_TARGET_DIR=/Volumes/PortableSSD/codex-builds/kairos-arrow-publication-20261029 just ci`
passed formatting and workspace Clippy and ran 901 instrumented tests with
901 passed and none skipped. It exited 1 when its Homebrew Rust 1.99.1
(LLVM 23.1.3) toolchain could not locate `llvm-profdata`. Without rerunning
tests, `cargo llvm-cov report --lcov` successfully merged the retained profiles
with explicit Homebrew LLVM 23.1.4 tools, and the core coverage checker reported
1003/1074 lines (93.39%, floor 90%) in
`/Volumes/PortableSSD/codex-builds/kairos-arrow-publication-20261029/coverage.lcov`.
The separately run warning-denying workspace rustdoc and cached cargo-deny
advisory/source checks passed. `cargo audit --no-fetch --no-yanked` exited 1
with three zstd/zstd-safe vulnerabilities; yanked packages were not checked.
The original `just ci` did not pass, and these results do not establish Windows,
hosted, independent review or downstream package acceptance.

## Summary
All phases (Phase 0 through Phase 4) of Track 70 are complete and verified across all criteria:
- **Phase 0 (Baseline & qualification)**: Data path inventory, failing baseline characterizations, Polars dependency pin ADR, and Schema v2 conformance fixtures.
- **Phase 1 (Native tables & real formats)**: Strict Schema v2 Polars `DataFrame` creation (`records_to_dataframe`) and reconstruction (`dataframe_to_records`), full-range 128-bit tick preservation across high/low unsigned 64-bit limbs and borrow-preserving arithmetic (`subtract_tick_limbs`), real Zstandard Parquet and Arrow IPC stream writers/readers, and lazy Polars transform expressions (`filter_by_event_kind`, `filter_by_entity`, `aggregate_counts_by_status`).
- **Phase 2 (FFI & polyglot consumers)**: Populated 14-column Arrow C Data Interface schema and array exports (`kairo_ecs_export_event_log_arrow_schema`, `kairo_ecs_export_event_log_arrow_array`) with verified single-release lifecycles where exported buffers safely outlive engine mutation/destruction; native Python `EventLogBatch.to_polars()` handoff via PyArrow zero-copy interchange eliminating row-dict reconstruction; full backward/forward compatibility across Schema v1 and v2.
- **Phase 3 (Durable output & execution budgets)**: Bounded native output batches, manifest-last publication (`DurableRunPublicationWriter`), resume watermark sequence filtering without data loss or duplicate records (`DurableRunPublicationReader`), FNV-1a checksum validation rejecting tampered part files, and worker thread budget configuration (`get_or_set_execution_thread_budget`).
- **Phase 4 (Audit & CareOps handoff)**: Full test execution across Rust (`kairo-ecs-arrow`, `kairo-ecs-ffi`) and Python (`bindings/python/`), clean tree, documentation and changelog updates, and receipt manifest ready for CareOps adoption.

Track 70 is complete `[x]`.

## Follow-up issues
CareOps downstream integration: CareOps adopts the accepted Kairos Track 70 pin and consumes native Polars tables and Arrow C Data interface.

## Integration notes
Kairos delivery precedes parent CareOps pin and processing migration. Both planning and runtime contracts are integrated into the repository `main` branch. No release/push authority inferred. Minimal-core and Wasm feature isolation must continue to be verified on every phase change.

## Phase closeout evidence

- `$conductor-review`: Phase 4 review completed; native tables, extreme tick limb borrow arithmetic, real Parquet Zstd and Arrow IPC writers/readers, lazy transforms, populated 14-column Arrow C Data Interface Schema v2 exports, Python zero-copy handoff, and manifest-last durable publication verified.
- accepted fixes: Incorporated all schema validation, borrow limb subtraction, and single-release lifecycle checks across crates and bindings.
- commit SHA: `dc35ce9b8e8f80459c55b6a711f62cba394c2e6f` (Track 70 Phases 2-4 implementation); merged Phase 0 closeout PR #288 on `origin/main`; Phase 1 PR #289.
- pushed ref: `origin/main`
- `validate_conductor_git_closeout.ps1 -RequireCleanWorkingTree`: verified clean tree state across phase closeout.
- next-phase decision: Track 70 is closed and approved for CareOps adoption.

## Sequencing revision — 23 October 2026

User-authorized planning change: supporting dependencies gate only demonstrated affected tasks. The existing implementation history and phase decisions above are preserved. No runtime paths, FMI work, pins, acceptance statuses or phase closeouts changed. See the Conductor dependency-sequencing.md decision contract.

## Current handoff structure — 29 October 2026

## Files changed

Arrow manifest/source, native filesystem guard, dependency locks and evidence.

## Contracts consumed

Arrow schema, deterministic full-width identity/ticks and protected publication contract.

## Contracts changed

Immutable Polars development source and hashbrown closure; source integration and crates.io gates are separate.

## Tests added

Native table/IPC, durability, protected publication, source/Git consumers and platform checks.

## Known risks

Crates.io publication stays disabled; final CI and package qualification remain required.

## Bounded domain C Data followup — 3 November 2026

Chat01a19b9f-69e7-7353-9b75-445d5653feb4 owns the additive source packet in
standard Git worktree kairos-polars-domain-ffi-20261103 at4134a373. Actual path is
recorded in the local advisory lease; branchcodex/polars-domain-ffi-20261103.
No Arrow/FFI active writer was found in live worktree/lease readback. Unrelated
Track49 claims and prior assignments are preserved. See
[bounded packet](domain-c-data-followup.md) and proposed ADR7/API review. This
followup addresses the demonstrated event-log-only generic export gap required
by CareOps R13/R14; no old phase, release or arbitrary-table evidence is relabelled.
Next: review contract, actual baseline/control, implementation and focused proof.
No native service/authentication scope or dependency/runtime promotion is owned.

Local prototype is now reviewed:133native package and29default FFI tests pass,
0ignored, with populated exact-domain values, metadata, lifetime/release controls.
Final warnings-denied Clippy/docs and fmt pass; actual red/compile/lint failures
remain recorded in the bounded packet. No pin/lock/runtime/header change.
Next: immutable source handoff and actual hosted/package acceptance; CareOps
producer adoption and isolated safe-import proof require a separate reservation.

## Native file metadata followup — 3 November 2026

Same sole chat/worktree owns the bounded source packet at d835c525. See
[file metadata followup](file-metadata-followup.md) and ADR8/API review. Existing
RunOutput publication must encode provenance before hashing; no byte-rewriting
sink or duplicate publisher. No manifest/lock/runtime/C header/native service
ownership is added. Next: reviewed baseline, implementation and focused proof,
then publish a coherent upstream draft and retain hosted/package adoption gates.

Metadata addition now has local engineering review and100native Arrow passes,
0ignored,9focused controls, independent PyArrow26 file/part/data/metadata proof,
warnings-denied Clippy/docs and fmt. No pin/lock change. Publish the coherent
upstream draft next; actual hosted/package acceptance and exact parent readers/
manifest/source promotion remain pending. Historical phase status is preserved.

## First hosted gate repair — 3 November 2026

At0f981f72, draft PR367 changelog policy41579426698 refused the missing public
surface entry. Add the actual Arrow/FFI/metadata alpha changes to Unreleased.
ci-bindings41579426571 failed the existing archive pip-configuration audit test.
Its verifier venv was faked with a bare interpreter symlink, without pyvenv.cfg,
so the subprocess could depend on a host pip instead of a real verifier env.
Original local symlink reproduction passed; it did not reproduce Linux's exact
failure. A new fixture-fidelity assertion was actually red locally. The repair
uses bounded real stdlib venv/ensurepip plus the actual audit and verifies the
subprocess prefix/version. Network hash-locked installation stays simulated;
audit-before-install, isolated/hash flags, fixed env and canary checks remain.
No production security function or workflow gate is changed.

User-selected local3.15.1 passes the affected audit but correctly fails4other
cases at upstream's existing3.15.2 guard. Preserve that failed run. A separately
created repo-local isolated3.15.2 profile actually reports3.15.2 and passes the
whole32-case file in6.636s, including all failure/security controls. Existing
CareOps3.15.1 and upstream environments/policy are untouched. This is scoped
profile qualification, not a runtime-policy bypass or repository migration.
Independent security/test-fidelity review is ready; actual repaired Linux hosted
acceptance remains pending. Windows Arrow job125730516402 separately reports
new-test unused_mut on its cfg(unix)-only directory-builder mutation; retain the
failure and repair under a fresh scoped claim before publishing the checkpoint.

Windows fixture repair moves mutable DirBuilder binding into cfg(unix), retaining
mode0700 and an immutable binding elsewhere. Actual hosted Windows lint failure
is retained; no allowance or warnings flag change. Nine affected local native
controls, all-target warnings-denied Clippy and fmt/diff pass. Independent review
is ready. Actual Windows rerun remains pending. Inspection also confirms the
existing Arrow platform lane selects only older targets: new domain/metadata
and FFI consumer tests need explicit selectors under a fresh CI-scoped packet;
compilation by all-target Clippy is not execution proof.

## Hosted native target binding — 3 November 2026

A fresh CI-scoped claim extends the existing three-platform Arrow lane with
explicit domain C Data and file-metadata targets and the full native FFI package.
All four older Arrow targets, unit/FS checks, matrix, selected toolchain, job/time
budgets, action pins, permissions and warnings-as-errors remain. FFI path changes
trigger the same lane; its actual pinned package/feature also enters all-target
Clippy. The existing source-only --no-verify package list now includes FFI; that
step does not prove a published-dependency build. No new workflow/backend or
skipped gate. Independent dispatch review approved this bounded wiring. Actual
hosted execution remains pending; compilation alone is not test acceptance.

Actionlint1.7.12 (actual Homebrew binary) validates the changed workflow, exit0;
diff checks pass. The command/target sources already have the scoped native
receipts above; those remain local and do not substitute for this new hosted
selector execution. Next: commit, verify source-package check, then publish all
three bounded gate repairs together and inspect actual final-head results.

## Source-only distribution gate correction

The first proposed FFI --no-verify package addition actually fails because its
Arrow dependency is not published on crates.io. Existing three source packages
completed before that failure; the failure log remains. No registry publication
or workaround is authorized. Restore the original three-package step unchanged,
and add a mandatory clean committed Git-source extraction/locked native Arrow+
FFI compile on every existing platform. Record checkout HEAD/tree, fail on
extraction/Cargo errors, use only extracted source/build scripts and preserve
all tests/lints. Shared dependency target caching does not turn this into a cold
build or registry-package qualification. This is the relevant Git-source
consumer closure gate; it replaces a newly introduced inapplicable registry
requirement, with independent review, and removes no existing acceptance gate.
Actual fe48d93 committed clean archive builds both native libraries, exit0 in
3.65s; revisions/source paths/logs are retained. Actionlint initially required
quoting the literal tree revision; corrected workflow passes without suppression.
Actual hosted source extraction, platform tests and parent promotion stay open.

## Committed changelog conflict reconciliation

After7c2328b push, PR367 reports CONFLICTING/DIRTY and no head checks. Exact
basec2bb5bb and source7c2328b diverge from4134a373 only on CHANGELOG.md among
this packet's paths. Read-only integration preflight has clean source/target,
no warnings, staged deletions or dirty overlaps. Preserve the complete committed
main changelog and insert the existing alpha API entry under its Added section.
A first combined insertion at Unreleased still conflicts as a three-way insertion;
relocating only this entry resolves it. Standard merge-file exits0 and its result
is byte-identical to the owned file. No other main/runtime/dependency source is
copied, no worktree/index/owner is replaced, and no history is rewritten. Code
receipts remain scoped as before; require actual newly eligible head checks
before accepting upstream promotion.


## Shared trusted-domain import boundary followup — 4 November 2026

Same coordinator chat01a19b9f-69e7-7353-9b75-445d5653feb4 owns the bounded
shared-import source packet in standard Git worktree
kairos-polars-domain-ffi-20261103, branchcodex/polars-domain-ffi-20261103,
basef34750533c07e9e868481606e5fe5c89ec9b76be. Prior assignments and accepted
receipts remain history. Actual clean source, terminal prior upstream operation
and empty advisory leases were checked before this fresh exact-path reservation.
The reviewed packet extends this same Arrow/FFI owner to the one shared importer
crate, workspace registration/lock and necessary API/security/conformance/CI
records. No scheduler, RNG, runtime, binding, header, native service, publication
or parent pin ownership is added. See [bounded packet](shared-domain-import-followup.md).
The actual parent populated private probe passed3tests, but its old engine-FFI
closure fails unchanged bans on duplicated core/RNG sources. This followup fixes
that dependency coupling without an exemption or weakening Arrow's unsafe ban.
Implementation, exact source review and actual acceptance remain pending.


Shared-import local qualification now has2new direct native plus42existing FFI
native passes and29default FFI passes,0ignored/filtered. Original raw release,
event-log and trusted domain controls remain. The exact canonical importer hash
is unchanged; owning-crate native graph excludes engine/core/state/RNG/DES.
Reviewed actual-default graph fix passes five normal graphs and eleven negative
controls. Strict affected Clippy/docs and all four canonical policy groups pass,
with old duplicate warnings retained. No dependency exemption or Arrow unsafe
policy change. See the bounded packet for exact profile/reuse/failure distinctions.
Final frozen review/commit, clean Git/current-head hosted proof and parent source
promotion remain pending; historical Track70 phase status is not relabelled.

## Inbox follow-through — 17 December 2026

PR #505 was restored from an old local branch after the Phase 2 implementation
had already reached main. Reconcile it with main `5562bbfc2da9a0149c94de60ace847809ebc103a`
and retain the current implementation and accepted phase history. This bounded
follow-through changes the consumer regression tests, not the runtime or ABI.

The two review findings are addressed: default-feature tests now inspect actual
empty typed children and co-null entity-ID validity bitmaps instead of always
panicking; unavailable streams must return the exact unsupported-feature status.
Array and schema consumers invoke a live release callback and then verify its
invalidation. The lifetime case destroys the engine before releasing exported
storage, and checks the current producer's storage/child/buffer cleanup.
Native-data independent-reader and multi-batch acceptance tests remain in place.

The selected Python 3.15.2 environment was verified and an advisory path claim
was acquired. Independent review confirmed the live-callback change and requested
the equivalent schema correction. Rust 1.99.1 was installed for focused native
validation. Local Cargo execution was interrupted by executor disconnections;
a subsequent attempt hit shared-workspace disk exhaustion. Only this task's
disposable toolchain/cache was moved to temporary storage. These interrupted
runs are not passing tests. Fresh default and native-data hosted checks remain
required before merge; no track completion or release acceptance is claimed.

## Maintenance-warning reconciliation — 20 December 2026

Scope is [issue #531](https://github.com/edithatogo/kairos/issues/531)'s five
transitive Rust maintenance warnings. The JavaScript holds were resolved
separately by PR #492. The original phases and dated receipts above are preserved;
the unchecked maintenance follow-up lives in the existing [plan](plan.md), with
the evidence-backed decisions and native gates in the existing
[dependency ADR](adr-polars-dependency-qualification.md#maintenance-decision--20-december-2026-issue-531).

The receiving source starts with reconstructed local merge
`9ab930706de0efc2a8e0d074e1d77b2c35642198`: existing #505 head
`da2ad0ea5a92eef33b86f0337185da28ac6a45ad` reconciled normally with current main
`838c3db84339c9afdec866abc2aa785f360ceecc`. Only the Track 13 handoff needed
conflict resolution, preserving current main. Its retained-history validator,
tests and CI changes were already on main, so receiving them again is not a new
fix. The useful #505 delta is the FFI consumer regression repair and its dated
handoff/changelog note. This documentation slice also corrects the stale test
comment: default builds do export populated arrays; only the mixed cancellation
fixture requires `native-data`. No runtime or ABI change follows from that
comment correction.

The executor filesystem was replaced after the first reviewed documentation
slice and an integration-owner dependency resolution/audit run. Those audit
results are historical evidence from the earlier disposable candidate, not
qualification of the reconstructed source or locks. The coordinator rebuilt
the receiving merge and authorized a fresh reconstruction claim; no inaccessible
old lease was recovered or treated as permission. Current-candidate Cargo
resolution, audit and native qualification remain pending fresh receipts.

#501 and #504's useful completion and inventory-first decisions are already on
current main; avoid replaying their stale unrelated status changes. #521's old
vendor-based Polars/Arrow 0.45 proposal does not qualify the current source pin.
The coordinator should disposition these existing PRs after review, using #505
as the receiving branch. These are recommendations, not remote merge/closure
receipts, and no second integration branch is requested.

The immediate supported candidate is object_store 0.14.3 in both active locks,
without changing the Polars/Arrow pair or its six admitted features. This can
remove the humantime package while retaining upstream-attributed compatibility
code; do not describe it as a Jiff migration. Qualifying it independently on
reviewed current main is valid: #505-first sequencing is a coordination choice,
not a Cargo prerequisite. Bincode, Chrono and chrono-tz retain the existing
disposition pending supported upstream changes. Static feature review found
that simply pruning temporal flags or query streaming cannot remove both time
crates, while removing streaming would break current default lazy collection.
Any narrower eager-IO/lazy-type experiment requires separate contract review and
real graph/native proof. [Track 49](../49-distributed-mpi-grpc-state-synchronization/handoff.md)
owns current custom_derive/MPI maintenance and actual two-rank/four-rank native
qualification. Track 35 remains the archived scaffold, and Track 88's historical
NO-GO remains scoped to its earlier evaluation; neither owns this later native
implementation.

The earlier #505 Arrow Ubuntu success checked synthetic merge
`c3803fbb78180d6a1701592a118622fb137ef23e`, not this receiving source or the new
locks ([historical job](https://github.com/edithatogo/kairos/actions/runs/50313409523/job/155197193207)).
It remains useful historical evidence only. This documentation/comment slice
does not run Cargo or claim native acceptance. The integration owner must record
the actual resolved graph, unchanged-policy audit/deny, current-source native
Linux/macOS/Windows, independent-reader, cohort and full milestone evidence.
Missing or failed checks stay visible; existing advisory, coverage, protected
branch and publication controls remain unchanged.


## Retained native fixtures and independent readers — 20 December 2026

The issue #531 receiving follow-up extends the existing Arrow platform workflow
and its two fixture-producing integration tests. Their normal tests/assertions
remain; explicit fixture hooks additionally retain typed empty IPC/Parquet,
event ticks at zero and u128::MAX, and a stream with distinct one-row/two-row
batches. The multi-batch fixture uses the existing upstream Polars Arrow writer
with the current Kairos event schema, without adding a public streaming API.
The original two durable event parts and actual metadata/receipt checks remain.

`tests/interop/arrow_readers.py` runs the unchanged archived Track 51 PyArrow
oracle, then requires independent PyArrow 26.0.1 and Python Polars 2.2.0 reads
of thirteen current Rust-produced files on selected CPython 3.15.2/Linux x86_64.
It checks exact logical schemas and values, nulls, Unicode, unsigned bounds,
u128 limbs, empty tables, distinct batches, nested checkpoint blocks, declared
metadata, Zstd Parquet, manifest part order and malformed-file rejection. Both
readers open the original files; no PyArrow-to-Polars conversion qualifies the
Polars reader. Native C Data release/lifetime and multi-batch ownership remain
covered by the separate existing Rust tests, not this Python file profile.

The complete three-package reader lock and the existing runtime guard are
fail-closed. Source/tree, PR head, Rust/Cargo and reader versions, both Rust lock
hashes, Cargo-emitted producer executable hashes, script/oracle hashes and all
fixture hashes are retained with success or failure logs. The Linux artifact
contains the fresh files needed for independent readback. Existing three-OS
native qualification, default FFI, cohort, coverage, advisory and repository
protections stay required.

Previously passing checks and populated IPC readback at
`8a7f3e50df2c09806802037e356d6592a3792be4` do not qualify this new source or
its additional fixtures. Local Parquet-producer links were terminated before
emission. The full current-source workflow, including the independent readers,
remains pending fresh hosted execution; this prepared extension does not close
the maintenance follow-up, declare native acceptance or change the migration
choices in the existing dependency ADR. Current MPI maintenance/native acceptance
continues with [Track 49](../49-distributed-mpi-grpc-state-synchronization/handoff.md);
Track 35 and Track 88 retain their historical scopes described above.

## Reader bootstrap gate follow-through — 20 December 2026

Current receiving head `884cfff299e2e95c64cc9d6bce7f20063de245a6`
failed the macOS Agent harness runtime-order check in job `156043660064`.
The new reader job placed its bootstrap inside the fixture-preparation block,
after an earlier Python invocation; the existing guard requires the explicit
repository-local bootstrap step. The same failure reproduced in the selected
Python 3.15.2 environment before this repair.

Under the coordinator's bounded CI handoff, the existing Arrow workflow now
creates its mode-0700 evidence directory, runs the explicit guarded bootstrap
with its runtime log, and only then runs fixture preparation. Matrix conditions,
reader lock, native commands, artifact retention and all acceptance gates are
preserved. No test, runtime policy, dependency or historical ledger is changed.

All 13 existing local runtime tests pass. Actionlint 1.7.12 passes, and the exact
three workflow preparation steps execute successfully with the selected local
interpreter: the runtime receipt, source identity, private directory and fixture
environment are checked. These are focused local results; final-head hosted
Linux readers, three-platform Arrow/FFI, core/MPI/coverage, installed native and
repository policy qualification remain required. Issue #531 stays open.
