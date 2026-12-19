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
- Check the website, TypeScript binding and template with separate Vite pins:
  8.4.4, 8.3.5 and 8.3.7 respectively. This candidate makes no new security
  acceptance claim for the separate binding graph.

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

## Actual local checks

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
