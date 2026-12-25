# Compatible dependency candidate — 19 December 2026

This bounded follow-through uses existing Kairos PR #492, based on
`4ed67ad400fb6ef8e5e34ab9f2d846ca00f28b58`, for repository-standards issue #57.
It incorporates the minimatch repair proposed by PR #493. Integration,
supersession of #493, and exact-commit hosted checks remain coordinator actions.
The source is a repair candidate; the security acceptance gates still fail.

## Changes

- Upgrade the integrity-pinned npm source from 12.2.1 to the maintained
  [12.2.3 release](https://github.com/npm/cli/releases/tag/v12.2.3), including
  its upstream bundled semver 7.8.6 repair.
- Retain the existing reviewed glob 14 and minimatch 11 override lines; select
  glob 14.0.9 and minimatch 11.0.18. Refresh the external semver copy to 7.8.6.
- Explicitly declare the already reviewed postcss-selector-parser 7.1.7 in the
  generated npm manifest. npm's lock refresh otherwise removed this dependency
  after its bundled copy was removed. The retained @npmcli/query 5.0.0 declares
  `^7.0.0`; its source-layout, registry-integrity and runtime-resolution checks
  remain mandatory. The focused repack test covers the generated declaration.
- Refresh the website to Vite 8.4.4 within Astro's declared `^8.3.5` range,
  with glob 14.0.9, minimatch 11.0.18 and semver 7.8.6. Vite's supported Rolldown
  1.5.1 dependency replaces duplicate 1.2/1.3 trees. Astro and SVGO stay on
  their existing releases.
- Align the active TypeScript binding and template with the website's Vite
  8.4.4. Keep Vitest and its mocker at 5.0.5. The binding follows Vite's supported
  Rolldown 1.5.1 and PostCSS 8.5.35 dependencies, including source-map-js 1.3.0
  required by PostCSS's `^1.3.0` range. Preserve the website's separate existing
  source-map identity contract and the shared exact-integrity checks.

The bootstrap's private HTTP-cache archive, index, license, installed consumer
paths and patch behavior are unchanged. Source and lock hashes now identify
the candidate bytes; they do not waive the raw audit or establish completed
website security evidence. The prior historical lock fixture remains unchanged.

## Source identities

The official npm source is
[`npm-12.2.3.tgz`](https://registry.npmjs.org/npm/-/npm-12.2.3.tgz), verified against
registry SRI
`sha512-ovmNRRe76Jvcp1E6iOePQ6H9Zr4XMOrqgfaeGNhtRvP3XSl2Lo/a9C1N5/jRlLLrsqCem/omgGdZHpZ5a6yn1Q==`.
Its SHA-256 is
`fa0711dd513fa1386bbad3962a292cb813461cb57dedf07d6eb7efe76dffe897`.

| Candidate input | SHA-256 |
| --- | --- |
| Generated npm archive | `9dfbd44c3166aad275949fd46f2deb177b03ee721ac3d6fcf53d72fe41bf6e78` |
| Bootstrap lock | `d25d6386eca7c2d86f9a39bfb029cf9357f80177352c7bab7420a04b51d8dc32` |
| Website lock | `ba99b52ffdb512f3a588976a1160a764df9b1cd6f8add84c57469c4fd35c92be` |

## Initial website and bootstrap checks

Commands ran from the isolated repository worktree using repo-local Python
3.15.2, Node 24.24.0, npm 11.21.3 for installation and the generated npm 12.2.3
for the bootstrap audit. Node 24.24.0 satisfies the packages' declared engines;
the hosted Node 26.13.1 lane remains separately required. The local receipts
record the base HEAD and exact changed-source hashes because the candidate was
not committed when these commands ran.

| Check | Result |
| --- | --- |
| Deterministic `prepare_npm_cli.py --check` | Pass |
| Clean bootstrap `npm ci --ignore-scripts` | Pass |
| Installed npm, parser, glob/minimatch and unchanged private-cache identity/resolution validator | Pass |
| Dependency pin / parser / strict-runner / workflow / identity / website-evidence Python tests | 5 / 7 / 5 / 7 / 5 / 15 passed |
| Website LLMS renderer and frozen graph tests | 4 passed |
| Bootstrap registry signatures | 191 verified signatures; 95 verified attestations |
| Clean website `npm ci` and exact-source cache adapter | Pass |
| Website `check:all` | Pass; 16 Starlight pages, 105 compatibility pages, links and quality validation |
| Website `check:sota` | Pass |
| Strict bootstrap raw npm audit | **Fail**, exit 1; 2 high affected package records rooted in tar |
| Website moderate-threshold raw npm audit | **Fail**, exit 1; 8 moderate affected package records rooted in css-what |

Receipts, raw stdout/stderr, input hashes and the actual registry audit JSON are
under the ignored local `artifacts/issue57-website/` directory. Each recorded
command has a matching `.receipt.json`. The bootstrap gate retains its real
`classification: failed` receipt under `strict-bootstrap/`; no completed
website-security marker was created. Local lease and context files are private
coordination state and must not be included in published evidence.

## Active TypeScript consumer follow-through

The second bounded change is prepared against unpublished parent commit
`9b1c592a5c8d513ad91d7829fa34f494cb3cb8db`. No hosted run is implied by that
prepared commit. A real baseline binding audit returned one critical Vite
record for [GHSA-p4f5-76q4-ffq7](https://github.com/advisories/GHSA-p4f5-76q4-ffq7),
covering `>=8.3.0 <8.3.7`; the active lock used 8.3.5. The template's previous
8.3.7 was already outside that range and is aligned to the qualified 8.4.4 pin.

The [Vitest 5.0.5 registry manifest](https://registry.npmjs.org/vitest/5.0.5)
declares Vite `^6.4.0 || ^7.0.0 || ^8.0.0`. Its retained mocker also supports
Vite 8. The normal `npm update vite --package-lock-only --ignore-scripts`
refresh preserves the binding root manifest and all Vitest, TypeScript and
Playwright versions. No binding override or unsupported peer range is added.
The exact source-map-js identity changes only for the binding because its new
PostCSS consumer requires 1.3.0. All nested-copy, registry URL, integrity,
missing-record and bundled-record checks remain enforced.

| Binding candidate input | SHA-256 |
| --- | --- |
| TypeScript package lock | `f8b0c8ea68e114cf5468800585489c6290ff33bb2cd5c11cb269be9f7ea822da` |
| TypeScript template manifest | `3af1ac120f350ecc6bcc0a7103014e4e3d139a160403cd5dee269fd9509157ff` |

| Current binding check | Result |
| --- | --- |
| Clean `npm ci --prefix bindings/typescript`, including `prepare`/build | Pass |
| `npm --prefix bindings/typescript run typecheck` | Pass |
| `npm --prefix bindings/typescript test` | 8 fixture and loader-contract tests passed with Vitest 5.0.5 |
| `npm --prefix bindings/typescript run test:policy`, including build | Pass; explicitly reports no native execution claim |
| `npm ls` for the installed Vite/Vitest/PostCSS/Rolldown/source-map chain | Pass |
| `npm audit --prefix bindings/typescript --audit-level=moderate --json` | Pass, exit 0; zero reported vulnerabilities |
| Shared dependency-pin suite with PR #528's trigger assertions preserved | 4 tests pass; workflow test fails in both docs workflows pending PR #528 integration |

The current shared suite retains PR #528's six-input trigger checks. This
PR #492 source still has the older workflow filters, so both docs workflow
subtests correctly fail on the missing template manifest trigger. The workflow
fix and final combined-source five-test pass are integration requirements;
the assertions are not weakened to make the old workflows pass.

These checks use the same qualified local Node/Python/npm runtime as above.
The fixture tests and runtime policy test do not demonstrate Rust/Wasm engine
execution. Cargo, rustup and wasm-bindgen are unavailable on the local PATH.
The exact-commit hosted TypeScript lane must still build the locked native
Wasm module and run `test:native` with that real module, using its selected
Node 26.13.1, Rust 1.99.1 and wasm-bindgen 0.2.130 toolchain. Browser smoke,
package dry-run and Rust validation were not expanded for this lock-only
binding change; no package publication or native source change is included.

The retained `active-binding-audit` receipt is the failing baseline. Candidate
receipts are `install-binding-vite`, `binding-typecheck`, `binding-tests`,
`binding-runtime-policy`, `binding-installed-chain`, `binding-current-audit`
and `active-binding-pin-contracts`, with raw output and input hashes beside
them. The earlier website/bootstrap results above remain tied to their first
candidate inputs; the current shared suite's integration failure is explicit.

## Remaining acceptance blockers

The website audit has no high or critical findings in this candidate, but its
three css-what advisories still propagate through eight package records.
Current SVGO 4.1.0 declares css-select 6 and css-what 7. The patched parser is
css-what 8.1.0; upstream [SVGO PR #2357](https://github.com/svg/svgo/pull/2357)
remains unmerged and unreleased at the checked head
`6fb9776992e1a480b88db8a13713317662fe470c`. Latest Astro 7.5.2 also declares
SVGO `^4.1.0`, so a newer Astro release alone does not remove this blocker.

The maintained npm 12.2.3 archive still bundles tar 7.5.22. The actual bootstrap
audit reports 23 tar advisories, including fixes requiring tar 8. This candidate
does not force that unsupported major into npm's `^7.5.22` dependency range.

Both strict audits, the complete source-bound website evidence process, and
exact-commit hosted checks remain required. Successful dependency installation,
registry signatures and the functional website build do not close those gates,
authorize a merge, or certify a package release.
