# Handoff

## Adapter profile qualification — 27 November 2026

The [binding run](https://github.com/edithatogo/kairos/actions/runs/45844634834)
passed at `7cd0b182dda61949e8f17592e7d78def523337fd`. The installed checks
below use that revision's adapter and Rust sources. The C# package adds the
two-target lock repair in `90f08e53be9795110f1e15f1384a70cff37dd4a4` and
selects the `0.4.0-beta.1` ABI v1 library. Package and input digests are in the
[qualification receipt](../113-beta-and-stable-release/evidence/phase1-20261127/profiles.json).

| Profile | Result |
| --- | --- |
| TypeScript/Wasm in Node 26.13.1 | Installed the `0.1.0` npm tarball into a separate consumer with no registry resolution. The exact hosted Rust/Wasm module passed ABI v1 scheduling, time and count assertions, reset and release. Missing selection and a missing module failed closed. |
| TypeScript/Wasm in Chromium 158 | Ran the installed package in the internal browser with web-target Wasm built by Rust 1.99.1 and wasm-bindgen 0.2.130. Both dispatch ticks were observed, counters and reset matched, and two missing-module controls rejected. |
| C# `net10.0` and `net11.0` | The stale lock blocked multi-target restore with NU1004. The repaired lock passed restore and packed both assemblies. The local-only NuGet consumer on macOS ARM64 used .NET 10.0.14 and 11.0.0 to dispatch and cancel events through ABI v1, reject an invalid library path and reject a freed handle. The hosted Ubuntu job passed four native cases per framework. |
| R 4.3.0 | Installed the archived package to a clean library and ran the external base-R data conversion smoke. All five legacy execution entry points returned the typed `kairoecs_native_required` error. |
| Julia 1.13.4 | All 46 assertions passed with an isolated depot. A separate external process loaded the archived package and reported the metadata-only profile. A discovered artifact still reported execution unavailable. |
| Go 1.27.4 | `go vet` and both cgo and non-cgo suites passed. A clean vendored consumer returned `ErrNativeNotConfigured`. With cgo enabled it needed the matching ABI archive header directory in `CGO_CFLAGS`; the default vendored layout could not find that header. |

These results qualify the executed profiles. The approved core product
scope stays in the [beta scope](../../release/beta-scope.md). Wider platform
coverage and executable R, Julia and Go adapters remain open.

## Native runtime acceptance — 25 November 2026

Phase 0 is closed. The binding inventory names each retired or unavailable
host entry point. The native-only implementation packet and exact candidate
binding CI exercised retirement controls and actual Rust-backed Python, C#
and Wasm paths. Go, R and Julia retain their documented unavailable or
data-only boundaries. [Runtime inventory](../../../bindings/runtime-policy.json) ·
[Implementation](../../frontier-implementation-20261107.md) ·
[Candidate binding CI](https://github.com/edithatogo/kairos/actions/runs/45051171197).

The frozen `native-core-v1` Rust SDK, C ABI v1 and CPython 3.15.2 adapter
are accepted on Linux x86-64 GNU and macOS ARM64 at
`e2875387ce45c34cd19716ea66f0102251a6aa6f`. Installed checks covered dispatch,
cancellation, wide ticks, foreign and retired handles, reset/free, buffer
ownership, and typed loader failures. The standalone Rust fixture and
installed CareOps executed against the same SDK. The downloaded macOS
library and wheel independently repeated the installed C fixture, six
Python lifecycle tests and four loader rejection controls.
[Support and replay contract](../../release/beta-scope.md) ·
[Installation receipts](../113-beta-and-stable-release/handoff.md#native-core-v1-decision--25-november-2026).

The independent Conductor review checked the frozen header and adapter,
retirement inventory, installed failure controls, and the scope of the
receipts. Phase 1 continues with the remaining adapter and platform profiles.
The [runtime inventory](../../../bindings/runtime-policy.json) states the
current boundary for each. The release candidate decision is recorded in
[Track 113](../113-beta-and-stable-release/handoff.md).

The maintainer accepted this exact two-platform beta and its seeded replay
break on 25 November 2026. This closes the beta-specific 109 support decision,
not the wider binding work. Track 109 does not claim installed support for
the remaining hosts, platforms or adapter operations.

## Registration history — 7 November 2026

Updated 7 November 2026. Status: In Progress; no implementation phase is accepted by this registration.

## Summary

Retire every executable non-Rust simulation core immediately and qualify supported native/Wasm adapters without silent fallbacks.

## Files changed

This track's specification, plan, metadata, contract, risk register, test matrix and index; coordinated programme records and registries. Runtime changes and hosted outcomes are recorded separately in the integration receipt.

## Contracts consumed

AGENTS.md, existing core/FFI/conformance/versioning contracts, the approved [programme](../../frontier-programme-20261107.md), Tracks 02, 12, 25, 63.

## Contracts changed

The programme establishes immediate Rust-only support; this track qualifies its own specific outcomes. No release/publication or downstream-pin acceptance follows from track registration.

## Tests added

Each implementation phase must add or identify the distinguishing oracles in test-matrix.md. Structural manifest/track checks are not native execution or scientific validation.

## Known risks

Breaking callers may currently depend on host traces that ABI1 cannot return; expose only real native operations and document the exact replacement. New native loading expands FFI/lifetime review obligations.

## Follow-up issues

Execute the unchecked tasks in plan.md with original owner handoffs. Keep unsupported capability claims and release gates blocked until their evidence exists.

## Integration notes

Use isolated bounded worktrees. The root integration packet combines disjoint changes after review; actual commit/PR/CI outcomes go in the programme integration receipt. Preserve old immutable receipts.

## Phase closeout evidence

No phase is closed. Record $conductor-review, accepted fixes, commit SHA, pushed ref, scripts/validate_conductor_git_closeout.ps1 -RequireCleanWorkingTree and the next-phase decision only when they occur. Current planning status is not execution evidence.

