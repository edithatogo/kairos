# Handoff — 09 TypeScript/Wasm Binding

Last updated: 2026-05-08

## Summary

TypeScript/Wasm now has a real package slice with scheduler ordering,
Track 04-shaped event-log roundtrip, browser-smoke-safe native Wasm
not-configured contracts, and a Rust wrapper over the Track 02 FFI engine
handle. The package now uses explicit `tsc`, Vitest, and headless Chromium
browser-smoke gates. The generated `wasm-bindgen` export layer is behind the
`wasm-export` feature so default Rust checks do not depend on local
`wasm-bindgen` build scripts.

## Files changed

- `bindings/typescript/src/index.ts`
- `bindings/typescript/src/index.d.ts`
- `bindings/typescript/scripts/browser-smoke.mjs`
- `bindings/typescript/scripts/build.mjs`
- `bindings/typescript/package.json`
- `bindings/typescript/package-lock.json`
- `bindings/typescript/test/index.test.ts`
- `bindings/typescript/test/conformance.test.ts`
- `bindings/typescript/README.md`
- `bindings/typescript/tsconfig.json`
- `crates/kairo-ecs-wasm/Cargo.toml`
- `crates/kairo-ecs-wasm/Cargo.lock`
- `crates/kairo-ecs-wasm/src/lib.rs`
- `conductor/tracks/09-typescript-wasm-binding/test-matrix.md`
- `conductor/tracks/09-typescript-wasm-binding/handoff.md`

## Contracts consumed

- Track 01 core type and scheduler contracts.
- Track 04 Arrow event-log schema contract.
- Track 02 FFI/native loading contract shape.

## Contracts changed

- TypeScript-facing API surface and Wasm adapter boundaries only.
- No shared contract files were changed.

## Tests added

- TypeScript scheduler ordering test for `(timeTicks, priority, sequence)`.
- TypeScript cancellation test for unknown, duplicate, and already-dispatched event IDs, with cancelled rows preserved in the event-log facade.
- TypeScript event-log JSON roundtrip test for `kairo_ecs.event_log.v1` rows.
- TypeScript schema metadata test for Track 04 field order, schema version, 12-byte handle hex, and 16-byte tick hex.
- TypeScript native Wasm `not-configured` and injected-loader tests.
- Browser ESM smoke test for the built package facade in headless Chromium.
- Rust wrapper tests in `crates/kairo-ecs-wasm` for the Track 04 schema constant, FFI scheduler status mapping, run count reporting, stats JSON, reset, and explicit free behavior.

## Validation run

- `npm ci` — pass.
- `npm run typecheck` — pass with `tsc --noEmit`.
- `npm test` — pass with Vitest: 2 files, 7 tests.
- `npm run test:browser` — pass after browser-launch approval; builds the bundle and loads it in headless Chromium over localhost.
- `npm run build` — pass.
- `npm pack --dry-run` — pass after allowing npm to write cache/log metadata outside the workspace. Tarball contents: `README.md`, `dist/index.d.ts`, `dist/index.js`, and `package.json`.
- `cargo fmt --package kairo-ecs-wasm --check` — pass.
- `cargo check --manifest-path crates\kairo-ecs-wasm\Cargo.toml` — pass.
- `cargo +stable-x86_64-pc-windows-gnu test --manifest-path crates\kairo-ecs-wasm\Cargo.toml` — pass: 3 unit tests and 0 doctests.
- `node tests\conformance\track07_13_hardening_check.mjs` — pass.
- `cargo check --manifest-path crates\kairo-ecs-wasm\Cargo.toml --features wasm-export` — blocked by local Windows linker selection; Git's `usr\bin\link.exe` returned Win32 error 5 while compiling `wasm-bindgen` build-script dependencies.
- `powershell -NoProfile -ExecutionPolicy Bypass -File conductor\tracks\06-python-binding-310-314\validate-bindings06-11.ps1` — pass on 2026-05-08 after the Track 11 facade restored the cancellation pending-state guard and rejection test.

## Known risks

- Wasm toolchain drift across Node and package-manager environments.
- Package layout drift before Track 15 owns dry-run release validation and Track 42 owns publication.
- Cross-language fixture mismatch if Track 12 changes after bundle code is written.
- The current Arrow roundtrip is a schema-shaped JSON boundary, not Apache Arrow IPC.
- The default Rust wrapper unit tests pass on the GNU toolchain. The optional `wasm-export` feature still depends on fixing the Windows linker path / SDK library search path.

## Integration notes

- Keep this track focused on local TypeScript/Wasm validation.
- Do not add npm publish automation or registry credentials here.
- Replace the injected-loader contract with the generated wasm-pack loader once
  the native artifact path is ready.
- No release, registry, or remote publication side effects were performed.

## Follow-up issues

No additional follow-up issues were recorded by this Conductor hygiene update.

## Scheduler cancellation benchmark evidence — 2026-09-30

Added `bindings/typescript/bench/scheduler-cancel.mjs` as a manual, bounded comparison of the base and candidate `SchedulerFacade`. Setup schedules 20,000 ascending events outside the timer; only 10,000 cancellations are timed. The seeded-random case uses LCG seed `0x84c0ffee` and Fisher-Yates ordering. Each repetition asserts the final queued/cancelled counts. The script compares the selected baseline commit to the checked-out source, emits raw samples and medians, and does not add timing assertions to CI.

Command: `/opt/homebrew/opt/node@22/bin/node --experimental-strip-types bindings/typescript/bench/scheduler-cancel.mjs --base 384e8546d69f9cbf2746fcb2ab646263256e6dec --events 20000 --cancellations 10000 --repetitions 3`.

Working directory: Kairos PR #84 worktree. Baseline source: `384e8546d69f9cbf2746fcb2ab646263256e6dec`; candidate source: `ca798012e9a5b95fe68d22684105d01a4e1368fd`. Toolchain: Node `v22.23.3`, Darwin arm64, Apple M1 Max. Exit status: 0. Raw output: `bindings/typescript/bench/results-node22-20k.json`.

Observed median cancellation-only speedups: 135.4x for reverse-end cancellation and 134.4x for seeded-random cancellation. These are synthetic local measurements and are not portable performance guarantees. The earlier PR-description 50,000-event / 495x measurement was not reproduced; a baseline setup attempt exceeded 50 seconds before the timed cancellation phase. The 50,000-event figure should not be presented as independently validated.

Additional focused checks after adding the benchmark: `npm ci --prefix bindings/typescript` passed on Node 22.23.3 with zero reported vulnerabilities; `npm run typecheck --prefix bindings/typescript` passed; `npm test --prefix bindings/typescript` passed (2 files, 7 tests); and the benchmark smoke run at 1,000 events / 500 cancellations passed its state assertions. `git diff --check` passed. Full hosted Actions for the updated PR head remain the integration gate.
## Phase closeout evidence

`$conductor-review` implementation review pass on 2026-05-08 found no in-scope TypeScript/Wasm package correctness findings after the status type hole in the event-log converter was fixed.

Accepted fixes: added real `tsc`, Vitest, and headless Chromium browser-smoke gates plus the status typing fix.

Commit SHA: blocked until a cleaned Track 09 closeout commit can be created.

Pushed ref: blocked until a cleaned Track 09 closeout commit can be pushed.

Strict cleanup gate `validate_conductor_git_closeout.ps1 -RequireCleanWorkingTree` must pass after commit and push.

Additional closeout evidence on 2026-05-08 confirmed `cargo +stable-x86_64-pc-windows-gnu test --manifest-path crates\kairo-ecs-wasm\Cargo.toml` passes, so the default Rust wrapper unit-test blocker is resolved.

## Full cancellation lifecycle follow-up — 2026-09-30

Review found that lazy cancellation left tombstones for `step()` to discard with repeated `Array.shift()`, moving quadratic array compaction into later dispatch. Commit `d962d9f7bd647d011ee5498ac67cf795bc7492d9` adds a queue-head cursor and amortized prefix compaction, a regression test that cancels 3,072 of 4,096 events before draining/inserting another event, and a benchmark that times both cancellation and complete dispatch drain. This supersedes the cancellation-only result above as the performance evidence for the candidate.

On Node `v22.23.3`, Darwin arm64, Apple M1 Max, baseline `384e8546d69f9cbf2746fcb2ab646263256e6dec`, candidate `d962d9f7bd647d011ee5498ac67cf795bc7492d9`, 20,000 events, 10,000 cancellations, and three repetitions, median full-lifecycle times were 2,009.505 ms baseline versus 18.368 ms candidate for reverse-end cancellation (109.4x), and 1,527.449 ms versus 3.717 ms for seeded-random cancellation (410.9x). The benchmark asserts every remaining event drains exactly once and the queue is empty afterward. Raw results are in `bindings/typescript/bench/results-node22-20k.json`.

Validation on the candidate source: `npm test` passed (2 files, 8 tests), `npm run typecheck` passed, benchmark completed with exit 0, and `git diff --check` passed before commit. The benchmark runtime archive was Node's official v22.23.3 Darwin ARM64 build and its SHA-256 matched the official `SHASUMS256.txt`. Fresh hosted Actions on the pushed commit remain required before this PR is considered ready.

2026-05-08 review reconciliation:

- `$conductor-review` result: no in-scope TypeScript/Wasm code defect was found, but closeout is process-blocked because commit and pushed-ref evidence remain blocked in the shared dirty worktree.
- Accepted fixes: central tracking was moved back to `In Review` to match the blocked commit/push evidence.
- Closeout evidence: pushed commit `42f3fd4c0b802b0c83a8f8e6f38a445a9e00fb1c` on `origin/main` records the reconciled review/status evidence.
- Next-phase decision: Track 09 is `Done`. Optional `wasm-export`/wasm-pack validation remains future toolchain work because the `wasm-bindgen` feature path still depends on local Windows linker setup.

## Development-tool floor reconciliation — 2026-10-04

The binding manifest and lock root now declare `^4.1.11`, matching the already reviewed installed Vitest 4.1.11 and template. Resolved dependency versions and integrity fields are unchanged. This is a Track 09 development-tool metadata update; it changes no Rust API/ABI or simulation behavior.

Refreshed against accepted main `10e67d8e2c44eabed2e5b001547afd6ce772a132` after PR203 merged. The obsolete PR195 audit exception, policy changes and scope test have been removed; the accepted strict private-tree audit and dependency controls are retained byte-for-byte. This change grants no release or publication authority.

Earlier local build, typecheck and eight binding tests on Node26.10.0 passed but are corroboration only, because declared support is Node >=22 <25. Final committed-source local receipts and exact-head hosted supported-node checks are required before merge and are retained in the closeout evidence.

## Active binding Vite maintenance — 2026-12-19

This bounded maintenance leaf is prepared on received main
`af34d1286baa212a3ff40db502835f8cf63ce112` for repository-standards issue #57.
It reuses the exact reviewed TypeScript lock and template bytes from candidate
`3d5fdba83ebfba8dbeecac09541b0fb9f44d1fd0`, bringing the active binding from
Vite 8.3.5 to 8.4.4 and aligning the template from 8.3.7 to 8.4.4. The old binding
version was in [GHSA-p4f5-76q4-ffq7](https://github.com/advisories/GHSA-p4f5-76q4-ffq7)'s
`>=8.3.0 <8.3.7` range; the template's old version was already outside that range.

Vitest and its mocker remain 5.0.5 and support Vite 8. The binding follows the
normal Vite 8.4.4 dependency chain through Rolldown 1.5.1 and PostCSS 8.5.35;
PostCSS requires source-map-js `^1.3.0`, resolved to 1.3.0. The binding root
manifest, TypeScript 7.0.2, Playwright 1.64.1, and all public/Rust contracts are
unchanged. No override or unsupported peer range is added.

The cross-track template and shared dependency-test edits are coordinated with
Track 13. The test qualifies the binding's Vite/source-map identities separately
and retains received main's complete website/bootstrap identities, exact URLs,
SRI checks, nested-copy checks and negative cases. All six docs trigger assertions
remain unchanged. Website/bootstrap repairs and their audit holds remain in
PR #492; this leaf does not carry those source or lock changes.

Fresh local checks on this leaf used repo-local Python 3.15.2, Node 24.24.0 and
npm 11.21.3:

| Check | Result |
| --- | --- |
| Shared dependency-pin/trigger suite | 5 passed |
| Clean binding `npm ci`, including prepare/build | Pass |
| Binding typecheck | Pass |
| Vitest 5.0.5 fixture and loader contracts | 8 passed |
| Runtime-policy check, including build | Pass; no local native execution claim |
| Current moderate-threshold binding audit | Exit 0; zero reported vulnerabilities |

The reused source had successful real Rust/Wasm receiving in
[CI Bindings run 50443182211](https://github.com/edithatogo/kairos/actions/runs/50443182211),
on Node 26.13.1, Rust 1.99.1 and wasm-bindgen 0.2.130. The native artifact source
was GitHub's PR merge `4a8fb291506b00319f3055eed12bd2331f8ea35d`, whose tree equals
reviewed candidate tree `37a6589148118401addd4d00d50d667809ae8aa1`. Its generated
module passed the actual scheduling/reset smoke. Current binding, Rust, Cargo,
fixture and CI-binding inputs match that source, so the expensive native build
was not duplicated locally. That prior run is corroboration; fresh required
hosted checks on this leaf's eventual commit remain the receiving gate.

Local command receipts, source/output hashes and raw audit JSON are under the
ignored `artifacts/issue57-binding/` directory. The coordinator will add the
required changelog note in a separate clean claim before publication. Workflow
routing and every required gate remain unchanged, including any full Rust lane
selected by the shared test path. This maintenance does not reopen Track 09's
historical phase status or grant package/release publication authority.
