# Handoff

Updated 2026-11-23.

## Installed consumer qualification — 23 November 2026

Integration chat `01a1fd18-51c7-7963-a3cc-d262d54582ba` reconciled the provider
in the Kairos closeout worktree. PR #419 corrected sink acknowledgment and
stream bound handling, then passed 69 checks including the native Arrow
matrix on Linux, macOS and Windows. Main commit
`3b3b8da0a7cdbd414e12a18722f189996a52c7ab` has the identical source tree to
candidate `875fec9ef6c76d72819200c30705460ec47fdec6`. PR #367 was superseded
and its two review threads resolved. [Integrated provider](https://github.com/edithatogo/kairos/pull/419).

| Consumer | Exact installed case | Result |
|---|---|---|
| CareOps | Archived main `9af99b5730d6aa5cef1c05bd48e90fd377b80cf2` replay and archived R143 source `ecbf0ffc9b11f152a36b513cb9ff19bc48fffe40`, each built against the extracted candidate SDK with Rust 1.99.1 on macOS ARM64 | Four replay cases, three populated ED/calibration/birthing schema cases and two independent lone-export lifetime controls passed. The ED lifetime run used seed 7 and four replications. A retained batch survived source file removal, frame drop and early C Stream reader release. |
| Innovate | Base `a9360c1ea3414eaf0e712dbb131d3e923e958571`, isolated receiving source `d04c80a605c5fa2af9bb89e5a145d1ee7af4ad96` and a macOS ARM64 CPython 3.15.2 wheel installed outside the source tree | 47 passed, zero skips. Seed 42 produced three real DES dispatches. Both import paths agreed on the complete 14-column event-log v2 schema, its fingerprint, and rows retained after producer and reader release. Safe holder drops exercised release. |

The CareOps SDK archive SHA-256 is
`28d24c6ba842541c61a779ad21eb8c089d1758801e687e498abb4f411cfda84e`.
The retained independent receipt with commands, exits, lock and log hashes is
`7236d99a62d7ad4196eba1d25c470d8aeba8ed465cf62bbebded182079b867fc`.
CareOps #199 provides the original R143 fixture provenance.
[CareOps source qualification](https://github.com/edithatogo/careops-sim/pull/199).

The Innovate wheel SHA-256 is
`6e0287310f2e7a0c731a8e23dc160b7797496bf258955b1a8110122403f612ae`.
The installed receipt with exact selectors and artifact hashes is
`cd4e25d899e75b0b2ab7571da553597e065d74a59eb77bb73a1b1909b2e76618`.
The bounded receiving patch is retained at SHA-256
`69ee272c9475b5dadc8f80142573258d8c8bf4a9acddbf3be89d8478b2bd338a`.
The receiving workspace uses the same immutable Polars `hashbrown` patch as
Kairos. The existing hosted main run supplies the earlier installed replay
and Innovate IPC evidence. [Innovate hosted baseline](https://github.com/edithatogo/innovate/actions/runs/45010882098).

Track 108 accepts this installed candidate. The Innovate candidate uses an
isolated receiving probe. Each consumer owns its shipping integration and pin
selection.

## Registry reconciliation — 29 October 2026

Integration chat `01a18344-cfb8-7711-8c38-fef1052b9fcf` owns this packet in
`/Users/doughnut/.codex/worktrees/kairos-track107-reconcile/kairos`, branch
`codex/pr337-integration-reconcile-20261029`, based on PR #337 head `bcb32a6`.
Scope is the registries, Track 106 historical metadata/handoff, Track 107's
eight planning records and this Track 108 record. There are no native objects,
authentication, runtime changes or pin promotions. Earlier assignments remain
history. Next operation is focused metadata/DAG/phase validation and review.

Hosted validation found the active registry skipped IDs 106 and 107. The
restored Track 106 row points to the existing archived record and closed
published receipt from PR #333; metadata now mirrors that historical closeout.
Track 107's planning files come from frozen PR #334 head
`56ac7691946d8cfc08f4d601e91ba4ea5547e886`, with an explicit Blocked status and
no accepted phases. No candidate runtime code, tests or fixtures are imported.
Track 108 now declares its actual Track 107 dependency and stays Blocked.
The sequential-ID validator and acceptance gates are unchanged.

Focused validation passed: Track 13 metadata (109 records), Conductor phase
gates, dependency DAG (zero errors/warnings), artifacts, metadata JSON parsing
and whitespace checks. Runtime tests are reused only as explicitly labelled
candidate history; none were run or claimed for this registration-only packet.

Independent review at `0725a4ce693d937ca304dfd36a8eab87006ac53c` found one
remaining human-table inconsistency: Track 106 still said In Progress and Track
107 was missing. The follow-up aligns the table with the machine registry and
archive link while keeping Tracks 107 and 108 Blocked. The reviewer otherwise
confirmed the planning-only scope and retained acceptance boundaries.

Hosted Windows setup validation then identified its active-directory-only
inventory: archived Track 106 was omitted. Setup inventory now includes both
active and archived records while retaining exact ID, cardinality, duplicate,
extra/missing and required-artifact checks. Focused synthetic fixtures exercise
archive inclusion and rejection of duplicate, extra and missing IDs. No
acceptance or runtime gate is skipped by this compatibility correction.

The focused inventory regression passed, including all three rejection controls.
`validate_conductor_setup.ps1 -SkipCargo` passed against the real active/archive
inventory. That local command deliberately excludes Cargo execution; hosted
Windows/Linux setup and the existing Rust gates remain required.

Planning only. Track 107 and the accepted CareOps baseline remain prerequisites. Issue: https://github.com/edithatogo/kairos/issues/336. No provider API, RNG fixture or consumer pin changed.

## Follow-up issues

Track 107 and CareOps acceptance remain open; do not promote provider pins.

## Integration notes

Registration is a proposal; the existing integrator retains main and pins.

## Phase closeout evidence

No phase has closed. Record `$conductor-review`, accepted fixes, commit SHA, pushed ref, `validate_conductor_git_closeout.ps1 -RequireCleanWorkingTree` result, and next-phase decision only when those events occur.

## Current handoff structure — 29 October 2026

## Summary

Registry reconciliation and blocked scientific alignment planning.

## Files changed

Conductor registries and planning records only.

## Contracts consumed

Track 107 dependency and unchanged phase-closeout gates.

## Contracts changed

No runtime, native object, authentication or downstream pin promotion.

## Tests added

Metadata, inventory, DAG and phase-gate validators.

## Known risks

Track 108 remains Blocked; no runtime acceptance is implied.

## Provider qualification and consumer readback — 1 November 2026

Chat `01a19600-0a41-7ca2-9e4b-e27d7339c8e7` owns the bounded Track 108
qualification packet in `/Users/doughnut/.codex/worktrees/track105-qualification/kairos`,
branch `codex/track108-provider-qualification`. Scope is this track directory.
Native scope is local Cargo provider tests and read-only downstream evidence.
The existing integrator owns shared records, promotion and merges.

The provider revision is `339aba155cc5ea7d393a5bd78a7947eddae26e03`.
[Track 107 closeout PR #345](https://github.com/edithatogo/kairos/pull/345)
records bounded CareOps acceptance of the byte-identical staged allocator.
It was open at readback. Two installed consumer gates remain.

| Consumer | Revision and evidence | Outstanding oracle |
|---|---|---|
| CareOps Sim | At `c8ac4171c8e9ff48852ccbcf8e7b77f0cdbaccba`, the `libs/kairos` gitlink selects `07410266bf54b6f73c59db2f8cbfbc5697c53734`. [R10.3 acceptance](https://github.com/edithatogo/careops-sim/pull/189) covers the bridge. The existing Kairos integrator recorded five differing seeded vectors on mainline. | Consumer owner must qualify candidate RNG trajectories, schema and Arrow ownership using installed CareOps workloads before any new pin. [CareOps #187](https://github.com/edithatogo/careops-sim/issues/187) |
| Innovate | At `83d556ba4995fd5f5238f4953e9a8af34976f464`, seven Rust dependencies select Kairos `fae901558f07b7b717a676adbafbe2cdc78dea1c`. The adapter selects `kairos_contract_reference` even when the caller requests the promoted bridge. [Binding manifest](https://github.com/edithatogo/innovate/blob/83d556ba4995fd5f5238f4953e9a8af34976f464/bindings/rust/Cargo.toml#L29-L36) · [Adapter test](https://github.com/edithatogo/innovate/blob/83d556ba4995fd5f5238f4953e9a8af34976f464/tests/unit/test_kairos_adapter_contract.py#L110-L129) | Consumer owner must implement native dispatch and exercise replay and Arrow ownership through the installed adapter. [Innovate #556](https://github.com/edithatogo/innovate/issues/556) |

Independent review confirmed these consumer boundaries. It also identified two ways
a closure check could pass incorrectly: an optional backend accidentally enabled
by default, and a WASM-only dependency invisible on the build host. The revised
check exercises both default and no-default dependency graphs, resolves the
WASM graph for wasm32-unknown-unknown, and rejects unexpected Arrow schema or
Polars imports. Isolated manifest controls verified that adding Arrow to the
default graph and Polars only to the WASM target both make the check fail.
Run it from the repository root with
`bash conductor/tracks/108-scientific-ecosystem-alignment/check-feature-closures.sh`.

Next operations are provider packet integration and separate downstream adapter
qualification. The shared registry remains Blocked.

## Current prerequisite and consumer readback — 3 November 2026

Chat `01a19bed-7060-7910-af22-38cb31f51446` owns this bounded
reconciliation in `/Users/doughnut/.codex/worktrees/kairos-track108-qualification/kairos`,
branch `codex/track108-reconciliation-20261103`, based on Kairos main
`0f5da40aadb76c06bc3b49d259e4713d2d1b56f2`. Its owned path is this handoff;
the integrator retains shared registries and provider promotions. No native
service, consumer adapter or pin is changed by this packet.

The earlier statement that Track 107 PR #345 was open is historical: it merged
as `4164c2114a305f36e1da4fc3970812b1a1d63f15`. That satisfies the Track 107
closeout prerequisite, not Track 108's separate installed-consumer gates.

CareOps main `672d3e8f78f5e502a760b9d41200fdbaf4d9d144` still selects
Kairos `07410266bf54b6f73c59db2f8cbfbc5697c53734` as its `libs/kairos`
gitlink. Its [scientific consumer issue](https://github.com/edithatogo/careops-sim/issues/187)
remains open. Its [Polars integration PR #199](https://github.com/edithatogo/careops-sim/pull/199)
is draft and explicitly retains populated C Data and complete consumer gates.

Innovate main `b9998addf32717438df92b23a306903e4db51620` still selects
Kairos `fae901558f07b7b717a676adbafbe2cdc78dea1c` for seven Rust crates.
Its adapter contract test still expects the reference backend when the
promoted bridge is requested. [PR #554](https://github.com/edithatogo/innovate/pull/554)
merged, but its installed Innovate-to-Voiage Arrow result is not Kairos native
adapter acceptance; [issue #556](https://github.com/edithatogo/innovate/issues/556)
remains open. The consumer owners retain adapter implementation and acceptance.

Kairos [PR #367](https://github.com/edithatogo/kairos/pull/367) remains a
separately owned draft; its platform checks do not establish downstream
acceptance. The retained 30-test provider receipt is for `339aba1`, and Cargo.lock
and provider sources differ from `0f5da40`; it is not a current-head runtime
receipt. At `0f5da40`, the feature-closure script passed for the locked default,
minimal, Arrow and Polars graphs, including its rejection controls. That
readback does not run the consumer or native runtime tests. Independent
reviewer `track108_review` identified the stale prerequisite and verified the
remaining consumer and source boundaries; these corrections are incorporated.

On the same source and worktree, `cargo test --locked -p kairo-ecs-core
--no-default-features --test conformance_fixtures` passed four tests, including
seeded replay. Both commands exited zero using Homebrew rustc/cargo 1.99.1;
the fixture SHA-256 was
`788b83467705488c8c8a629f1d607c4a39566a4ad2f7f9332a21bdc6722babb7`
and Cargo.lock SHA-256 was
`6f0517d02ffb3555b410ff2ae97892b8c639341785c65b5ae3864dbb6374bde7`.
Logs retained under `~/.codex/private-artifacts/kairos-track108-qualification/`
have SHA-256 `fd1937a0170909a5377ea779208d5a24644ee48f17741e20ec4c0962dd6a80e4`
(core) and `06132a90ba3c11e779908a8f8360612cd6feb23b6e602eb388c8260cd5bd6c0b`
(closure). These focused checks do not replace the other matrix or hosted gates.

The remaining provider selectors were then run from this worktree at `f01448d`
(whose only change from `0f5da40` was this handoff). With the same Homebrew
Rust 1.99.1 toolchain and locked inputs, Arrow schema compatibility passed four
tests, native schema passed six, Polars tables and schema passed nine, and
C Data ownership passed seven; all four commands exited zero. The selectors
are the corresponding commands in the test matrix. For the Polars and C Data
commands, `CARGO_BUILD_JOBS=4`, test/dev debug info was disabled and
`CARGO_TARGET_DIR` was `/Volumes/PortableSSD/codex-builds/kairos-track108-0f5da40-20261103`.
The measured wall time and maximum RSS were 339.18 seconds and 1,623,162,880
bytes for the Polars command, and 16.46 seconds and 1,156,153,344 bytes for
the C Data command. The Polars linker warned that its `__eh_frame` section
exceeded compact-unwind encoding limits; the tests passed despite the warning.

The first Polars build was stopped before tests when the system disk became
critically low; its partial log is retained and no result is claimed for it.
The isolated build output was cleaned after the process stopped, then the
commands above ran on the external volume. In the private log directory above,
the SHA-256 values are `45ccb482c9417b24373cbe9bbc14e21be6fa79d47465e2a6ea9a8d7238ed23ba`
(schema), `cbd4295b7f3de51cbdb21b4165395ef7ddc6f582264dc4ea14b4a46eb6bf158f`
(native schema), `c25036f9ca4947030882926dc12373e6bb32d8c973cdcc23e28d6eff4ab8fe2f`
(Polars), `84fe7cf1c5def06403bc8819108e02c2261d614e0527705dee98b195ecdf176e`
(C Data), and `37953512405ea3fb76a646393d9b23a3a412b85bbbaab0e1391d5b5a55033678`
(interrupted build). These 26 additional provider tests, together with the four
core fixtures above, do not prove either consumer's installed behavior.

Next operation: qualify the selected provider revision and the actual installed
CareOps and Innovate workloads through their existing owners, including native
dispatch, replay, schema and buffer lifetime. Keep the track Blocked and retain
the existing pins until those results and the integrator's decision are recorded.


## Digital Equity stateful scheduler extension — 30 December 2026

[Versioned receiving record](digitalequity-stateful-scheduler-20261230-v1.json)
binds the verified current main `a022f0be7380025b53a5f35933aa944ebfd11a76`.
Four new Python native controls exercise zero budgets, partial continuation,
later equal-tick submissions, exact integer types, pending statistics and
atomic past-time/range refusals. Four Rust controls cover full trajectory
identities and copied metadata, the distinct raw u128/backdated contract, and
sealed occupancy with an independently specified 6 then 4 bed-tick answer.

The Python controls passed on CPython 3.15.2 against the actual C ABI compiled
from unchanged source using local Rust 1.99.0. This is a bounded diagnostic;
the declared Rust 1.99.1 locked build, new Rust tests and existing repository
gates remain required. CI Bindings already discovers the new native test;
CI Core already includes the new Rust integration target. No workflow changes
or historical 603-schedule/3,840-clock reruns are part of this slice.

Commands for the frozen candidate are
`cargo test --locked -p kairo-ecs-des --test stateful_trajectory_contract` and
`python -m unittest discover -s bindings/python/native_tests -v` using the
existing explicit native library setup. No track phase or provider promotion
is closed by the local diagnostic.

NativeEngine does not yet expose complete Arrow event-log import, and its
opaque event handles are distinct from the exported internal EventId. Payload
copy/join policy and the application cascade's actual dispatch/occupancy
binding therefore remain concrete consumer work. Existing provider pins,
failed receipts and production implementations remain intact.


## Digital Equity native identity and log candidate — 30 December 2026

[Versioned binding handoff](digitalequity-native-event-binding-20261230-v1.json)
implements the next concrete interface gap after PR #554. Track 02 supplies an
optional ABI-v1 identified-submission result; Track 109's NativeEngine imports
the existing native Arrow log into copied EventLogBatch values. ADR 0029 records
identity namespaces, the LargeUtf8/Utf8 physical-profile distinction, lifetime,
compatibility and consumer ownership. Existing scheduling methods are unchanged.

Local actual-native diagnostics passed four Rust FFI controls and thirteen
Python native tests, including three new identity/copy/IPC cases. The selected
Python is 3.15.2; direct-rustc 1.99.0 and PyArrow 27.0.0 are explicitly limited
local profiles. Old ABI-v1 methods still dispatch against the original library,
and its absent identity symbol refuses before mutation. Declared Rust 1.99.1
locked CI, exact-head independent review and normal protected receiving remain
required. No provider promotion, shared-register closeout or production
retirement is recorded. Historical receipts and observed failures are retained.

Consumer payload-copy/rollback, run-scoped metadata and real application cascade
dispatch remain separate integration tasks. This API transports authoritative
native identities and logs; it does not assign scientific or publication
authority to a synthetic event.

[Binding receiving addendum v2](digitalequity-native-event-binding-20261230-v2.json)
receives the mandatory changelog and PR #554's recorded native evidence without
changing implementation bytes. The final frozen candidate still requires its
own declared native gates, independent panel and protected receiving.
