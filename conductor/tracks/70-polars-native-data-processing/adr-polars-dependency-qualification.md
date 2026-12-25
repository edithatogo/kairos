# ADR: Polars & Arrow-rs Dependency Qualification and Architecture Contract

## Context
KairoECS requires native tabular processing, reliable Parquet/Zstd persistence, Arrow IPC streaming, and C Data Interface polyglot interchange. Historical tracks relied on bespoke handwritten encoders/decoders (`SMOKE_HEADER` TSV, custom pseudo-Parquet with `"PAR1"` markers, and mock C capsules), which are generic non-differentiators.

## Decisions

### 1. Library Selection & Version Pin
- **Primary Tabular Engine**: `polars` (v0.45+).
- **Arrow Spine**: Arrow `60.0.0` (as aligned with `arrow-schema = "60.0.0"` in `crates/kairo-ecs-arrow`).
- **Feature Isolation**: Polars is strictly contained in `crates/kairo-ecs-arrow` (behind explicit optional feature flags where needed) and native CLI binaries (`crates/kairo-ecs-cli`). It is strictly forbidden from minimal core (`kairo-ecs-core`, `kairo-ecs-types`) and Wasm/browser runtimes (`kairo-ecs-wasm`).

### 2. Schema v2 Contract
- **Generational Entity IDs**:
  - `entity_id_index`: `UInt64` (required / nullable in lockstep with generation)
  - `entity_id_gen`: `UInt32`
- **Simulation Time (Full 128-bit Range)**:
  - `time_ticks_hi`: `UInt64`
  - `time_ticks_lo`: `UInt64`
  - Lexicographical limb subtraction preserves numerical ordering without float rounding.
- **Run Manifests**:
  - SHA-256 digest of normalized effective inputs and schema fingerprint.
  - Manifest-last atomic publication.

### 3. Durability & Recovery
- Bounded batch flushing.
- Parquet with Zstd compression.
- Arrow IPC streams for inter-process communication.

## Maintenance decision — 20 December 2026, issue #531

The version selections above record the original architecture decision. The
current inspected source is main `838c3db84339c9afdec866abc2aa785f360ceecc`;
historical phase receipts are not fresh qualification of this maintenance work.
The [current native manifest](../../../crates/kairo-ecs-arrow/Cargo.toml) pins
both `polars` and `polars-arrow` to upstream revision
`96439685eb2f95108f51087d2b76091917f2593c`, with compatible version requirement
`0.55.1`, and selects `lazy`, `parquet`, `ipc`, `ipc_streaming`, `fmt` and
`dtype-u16`. `arrow-schema` is separately declared at `60.1.0`; its Rust types
are not interchangeable with Polars Arrow. Retain the immutable upstream
hashbrown patch in the root and standalone cohort consumer, default-off native
features, and `publish = false` until a separately qualified release permits
registry publication.

### Dependency decisions and compatibility boundaries

These are the five transitive maintenance warnings tracked by
[issue #531](https://github.com/edithatogo/kairos/issues/531). The JavaScript audit
holds were resolved separately by [PR #492](https://github.com/edithatogo/kairos/pull/492).

| Dependency at the inspected baseline | Decision and owner | Required compatibility evidence |
|---|---|---|
| `humantime 2.4.0`, RUSTSEC-2026-0542, through `object_store 0.14.2` | Track 70: qualify the supported `object_store 0.14.3` update using Cargo's normal resolver in both active locks, retaining the Polars source pin. | Review every changed transitive package, local filesystem and supported storage configuration behavior, native formats and consumers; establish actual removal of the package/advisory match in both locks. |
| `bincode 2.0.1`, RUSTSEC-2025-0141, through `polars-utils/serde` | Track 70: retain the existing disposition pending supported upstream serialization removal/replacement or a separately accepted feature reduction. | A serializer transition must prove the formats actually used by Polars, configuration, enum/null/nested cases, old/new readability or explicit version refusal, and deterministic behavior. |
| `chrono 0.4.45`, RUSTSEC-2026-0543, through Polars and object_store | Track 70: retain pending a supported upstream temporal migration. Jiff and time are evaluation alternatives, not root-manifest substitutions for Chrono types. | Preserve epoch/unit conversions, supported ranges, pre-epoch values, calendar arithmetic, parse/format behavior and temporal metadata across Rust, Arrow and affected consumers. |
| `chrono-tz 0.10.4`, RUSTSEC-2026-0555, through Polars | Track 70: coordinate with the Chrono transition; do not remove named timezone functionality to clear a warning. | Record TZDB version/source and preserve fixed-offset/named-zone round-trips, ambiguous/nonexistent local-time policy, cross-platform determinism and replay. |
| `custom_derive 0.1.7`, RUSTSEC-2025-0058, through `conv 0.3.3` and `mpi 0.8.2` | Track 49: retain pending a supported rsmpi conversion-chain migration; see the [current MPI handoff](../49-distributed-mpi-grpc-state-synchronization/handoff.md). | Preserve numeric/count/displacement error behavior and ABI/thread/lifetime contracts, with actual enabled two-rank/four-rank qualification. Default-off checks do not qualify MPI execution. |

The pinned [Polars workspace manifest](https://github.com/pola-rs/polars/blob/96439685eb2f95108f51087d2b76091917f2593c/Cargo.toml)
allows `object_store ^0.14.2`. The published
[0.14.3 release](https://github.com/apache/arrow-rs-object-store/releases/tag/v0.14.3),
at `f6b63d9be6524fdf5af0a7fd6142ea9318c16cd7`, removes its external humantime
dependency. It retains an attributed, upstream-maintained
[duration implementation](https://github.com/apache/arrow-rs-object-store/blob/f6b63d9be6524fdf5af0a7fd6142ea9318c16cd7/src/config/humantime.rs)
derived from humantime, with an intentional overflow-to-error correction and
[licence provenance](https://github.com/apache/arrow-rs-object-store/blob/f6b63d9be6524fdf5af0a7fd6142ea9318c16cd7/NOTICE.txt).
The claim is removal of the package and its advisory match, not elimination of
all humantime-derived code or a completed Jiff transition. Its
[manifest](https://github.com/apache/arrow-rs-object-store/blob/f6b63d9be6524fdf5af0a7fd6142ea9318c16cd7/Cargo.toml)
still requires Chrono and raises the Rust floor to 1.95, within the selected
Kairos 1.99.1 toolchain. Eligibility and the complete resolved closure still
require the existing publication-age, source, licence and advisory checks.

For bincode, the pinned [Polars serialization implementation](https://github.com/pola-rs/polars/blob/96439685eb2f95108f51087d2b76091917f2593c/crates/polars-utils/src/pl_serialize.rs)
contains both bincode compact serialization and a MessagePack mode. Selecting
the MessagePack mode does not remove the compiled bincode dependency.
[Wincode](https://docs.rs/wincode/latest/wincode/) offers conditional byte
compatibility with matching schemas/configuration, while
[postcard](https://docs.rs/postcard/1.2.0/postcard/) is a possible versioned Serde
format rather than a byte-compatible substitution. Bitcode and rkyv also require
format/schema review. None is adopted by this decision or substituted through
a local patch. These internal formats are distinct from IPC and Parquet, which
retain their own independent-reader requirements.

Polars' earlier [Jiff proposal #28461](https://github.com/pola-rs/polars/pull/28461)
is closed without merging; its current [proposal #29110](https://github.com/pola-rs/polars/pull/29110)
was open and draft at review. Neither is a supported released migration.
Review exact eventual source for date range, fractional/offset parsing, calendar
windows and timezone semantics; adopting a maintained time library alone does
not prove consumer compatibility. object_store's public Chrono types are a
separate inbound path that must also migrate.

### Feature reduction: preserve lazy and streaming contracts

At the pinned source, facade `parquet` and `ipc` enable query `streaming`.
With `lazy` enabled this admits `polars-stream`, whose `polars-io/file_cache`
edge enables cloud/object_store and serde; `polars-utils/serde` admits bincode.
See the immutable [facade features](https://github.com/pola-rs/polars/blob/96439685eb2f95108f51087d2b76091917f2593c/crates/polars/Cargo.toml),
[stream dependencies](https://github.com/pola-rs/polars/blob/96439685eb2f95108f51087d2b76091917f2593c/crates/polars-stream/Cargo.toml)
and [IO features](https://github.com/pola-rs/polars/blob/96439685eb2f95108f51087d2b76091917f2593c/crates/polars-io/Cargo.toml).
The IPC stream file-format feature is distinct from the query streaming engine.
Disabling top-level temporal/timezone flags cannot remove Chrono, which is an
ordinary Polars Arrow dependency, or chrono-tz: the mandatory core-to-row-to-
compute `cast` path enables Arrow's chrono-tz dependency, and Parquet also
enables `cast`. The [row](https://github.com/pola-rs/polars/blob/96439685eb2f95108f51087d2b76091917f2593c/crates/polars-row/Cargo.toml),
[compute](https://github.com/pola-rs/polars/blob/96439685eb2f95108f51087d2b76091917f2593c/crates/polars-compute/Cargo.toml)
and [Arrow manifests](https://github.com/pola-rs/polars/blob/96439685eb2f95108f51087d2b76091917f2593c/crates/polars-arrow/Cargo.toml)
establish these additional routes.

A bounded future experiment could retain facade lazy/IPC-stream types and use
same-revision `polars-io` directly for eager IPC/Parquet, avoiding the facade
flags that admit query streaming. Static review found this worth evaluating for
bincode/object_store only; no complete Cargo graph or native equivalence is
claimed. It cannot remove Chrono/chrono-tz at this pin. More importantly,
[`LazyFrame::collect()`](https://github.com/pola-rs/polars/blob/96439685eb2f95108f51087d2b76091917f2593c/crates/polars-lazy/src/frame/mod.rs)
uses `Engine::Auto`, which selects streaming under default optimization flags.
Without that feature the selected path panics. The three current
[`polars_interop.rs` helpers](../../../crates/kairo-ecs-arrow/src/polars_interop.rs)
use `.lazy()...collect()`. Explicit in-memory execution would change query
strategy and require review of downstream LazyFrame defaults, scan/sink APIs,
ordering, bounded memory and performance. Preserve the accepted lazy
post-processing/public-type contract; do not apply this as a flag-only cleanup.
A reduced optional profile also does not remove packages from locks while the
full supported profile remains available.

### Existing PR reconciliation

The following dispositions are recommendations for the existing queue, not
claims that remote PRs were closed or merged. All four were open and unmerged
when refreshed for this review.

| PR and inspected head | Receiving decision |
|---|---|
| [#501](https://github.com/edithatogo/kairos/pull/501), `80f262ae8b80cab2051d18b68ce0c3d35714ed5d` | Documentation completion/email-rule intent is already represented on current main. Do not replay stale unrelated track statuses; propose superseded disposition after coordinator review. |
| [#504](https://github.com/edithatogo/kairos/pull/504), `51bf7105e2b8e6fbce9e5c15b476229959033aeb` | Inventory-first, task-specific Tracks 93/94/96 prerequisites are already present. Preserve those decisions and historical receipts; no new runtime migration follows from this donor. |
| [#505](https://github.com/edithatogo/kairos/pull/505), `da2ad0ea5a92eef33b86f0337185da28ac6a45ad` | Reuse this integration branch, receive current main normally, and preserve its useful default/native FFI regression repair. Current main already contains its retained-history CI/validator work. Require fresh checks on the final received source and locks. |
| [#521](https://github.com/edithatogo/kairos/pull/521), `e1cb7da43e4088038d5b4d4aae8decc9a73dd84a` | Do not revive its older Polars/Arrow 0.45 vendor patches as a warning fix. It does not qualify the current immutable upstream closure or prove removal of these dependencies. |

Track 70 coordinates the shared paths and one receiving branch. Receiving #505
before the object_store update is a sequencing preference, not a technical
dependency: the resolver update can qualify independently against reviewed
current main. Preserve the useful FFI tests in whichever final source is
received, without creating a duplicate integrator. Track 49's `distributed-agent`
owns current MPI implementation and maintenance, with `pdes-agent` reviewing
scheduler/replay implications. [Track 35](../35-distributed-simulation-mpi-grpc/handoff.md)
remains the archived scaffold, and [Track 88's evaluation](../88-mpi-robustness/adr-rsmpi-mpi-evaluation.md)
preserves its historical NO-GO. The later [native qualification](../49-distributed-mpi-grpc-state-synchronization/native-runtime-qualification-20261103.md)
belongs to Track 49; no runtime/feature removal is inferred from the Polars decisions.

### Native qualification and acceptance

1. Resolve both root `Cargo.lock` and
   `tests/fixtures/cohort-consumer/Cargo.lock` normally. Record the complete diff,
   exact source/tree and lock digests, selected features, toolchain/host, registry
   checksums, publication/yank status and advisory database revision. Confirm
   all parents of each warning with the actual graph. Run normal audit and deny
   checks under the unchanged [policy](../../../deny.toml), including
   `unmaintained = "workspace"` and `yanked = "deny"`; add no ignores or source
   exceptions. The expected #531-only delta is root five to four and cohort four
   to three, removing RUSTSEC-2026-0542 only. Fresh database findings require
   their own disposition; these counts are not an audit result.
2. Run the existing [Arrow platform lane](../../../.github/workflows/arrow-platform.yml)
   on Linux, macOS and Windows with the final source/locks: Arrow FFI imports,
   filesystem guards, native IPC/Parquet/metadata/durable publication, populated
   FFI consumer tests, cohort tests/executable, strict affected Clippy and clean
   committed-source compilation. Run the default-feature FFI suite and existing
   core/Wasm graph isolation as well. A cached Linux run or `cargo package
   --no-verify` alone does not qualify the other platforms or installed artifacts.
3. Produce fresh fixtures for actual independent PyArrow and Python Polars
   readers. Test empty/null/multi-batch data, full u128 ticks and generational
   IDs, schema/units metadata, Zstd and C Data lifetime/release ownership.
   Existing Rust tests with "independent" in their names also use Polars
   readback; those names do not establish a separate-reader run. Preserve exact
   event/seed/ID/count/order replay, join cardinality, bounded memory/threads,
   manifest-last failure/restart recovery and the accepted finite-float tolerance
   `1e-12 + 1e-10 * abs(reference)`, without hiding null/NaN differences.
4. For object_store, qualify supported timeout/retry duration strings, unit
   aliases/fractions/whitespace, formatting and invalid/overflow handling;
   explicitly assess the upstream overflow correction. For eventual serializer
   or temporal migrations, add the dependency-specific oracles above against
   the supported upstream source before changing formats or supported ranges.
   MPI changes additionally require [Track 49's native qualification obligations](../49-distributed-mpi-grpc-state-synchronization/handoff.md),
   including real native rank/thread and checkpoint/replay evidence, not a stub
   or feature-absent pass.
5. Preserve the existing full Rust, native-beta installed-artifact, binding,
   dependency review, security, coverage and repository protection gates.
   Workspace coverage must not regress against the exact trusted base; keep
   the configured core floor. Record actual command/cwd/commit/toolchain,
   seeds/input hashes, exit status and artifact paths, distinguishing local,
   hosted, pending and unavailable results. Refresh acceptance/Scorecard evidence
   only on the actual received commit; donor checks are historical. This work
   neither advances the downstream CareOps pin nor authorizes publication.

The follow-up remains in this track's [plan](plan.md) and [handoff](handoff.md).
No historical phase receipt is overwritten, and no maintenance warning is
reported resolved before the actual graph and unchanged-policy evidence exist.
