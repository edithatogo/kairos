# Kairos source-package license readiness

- Owner: Codex chat `01a1e3d8-fb04-7010-a038-2a5478662a5d`.
- Worktree: `/Users/doughnut/.codex/worktrees/kairos-crate-license-readiness/kairos`.
- Branch: `codex/kairos-crate-license-readiness`; base
  `a1f6283575ad26918230adc122a99b5c08fc4da3`.
- Bounded issue: the six Kairos source packages consumed directly or
  transitively by Innovate omit the license texts for their currently declared
  `Apache-2.0 OR MIT` terms. Add exact copies of both existing repository license
  texts inside each package and verify the actual generated archives.
- Allowed files: `LICENSE-APACHE` and `LICENSE-MIT` under each of
  `crates/kairo-ecs-{types,rng,core,state,abm,des}/`, plus this uniquely named
  handoff. `target/crate-license-readiness/` is the owned ignored build output.
  The shared workspace license declaration, manifests, pins, release workflow,
  existing source terms and other writers' state are outside this lane.
- Native scope: local Cargo source packaging and archive inspection. No
  registry mutation or publication is implied by this correction.

## Registry and dependency observations

- On 16 November 2026, exact crates.io API queries returned HTTP 404 for all
  six names. The Innovate plan names five direct dependencies but omits the
  transitive `kairo-ecs-state`. Innovate's actual Git dependency is `a1f6283`,
  not the older revision named in that plan. A 404 does not reserve a name or
  establish ownership, release permission, or permanent absence.
- The current manifests specify `0.0.0` for types, rng, core and state, and
  `0.1.0` for abm and des. A release owner must select and qualify the actual
  version set. The dependency order is types, then rng/core, then state, then
  abm/des; core's development dependency on rng makes the listed order useful
  for an individually verified release as well.
- Registry presence and trusted-publisher/account setup, selected versions,
  source-license declaration alignment, hosted release gates and an accepted
  artifact remain open. The repo's existing workspace declaration remains
  `Apache-2.0 OR MIT`; copying its current texts does not decide the user's
  Apache-2.0 project-code alignment or alter any inherited license.

## Local red/green package evidence

- Rust/Cargo `1.99.1`, repo-local CPython `3.15.2`; root Cargo.lock SHA-256
  `6f0517d02ffb3555b410ff2ae97892b8c639341785c65b5ae3864dbb6374bde7`.
  The first `--offline` package attempt failed because `arrow-schema` was absent
  from the local index cache. The same online, locked six-package build worked.
- Before the fix, actual `cargo package --locked --no-verify --allow-dirty`
  archives for the six packages failed the archive inspector: all twelve
  expected license members were missing. Those baseline archives and the
  rejection log are retained under `target/crate-license-readiness/baseline/`
  and `target/crate-license-readiness/baseline-license-check.log`.
- After the fix, `cargo package --locked --allow-dirty -p kairo-ecs-types -p
  kairo-ecs-rng -p kairo-ecs-core -p kairo-ecs-state -p kairo-ecs-abm -p
  kairo-ecs-des` exited 0, packaging and compiling all six through Cargo's
  temporary local registry. Each archive contains both regular license files,
  byte-for-byte equal to the repository root copies, and retains the existing
  license declaration. No source or dependency graph changed: an archive-level
  comparison found only the two new license files, dirty-worktree VCS metadata,
  and dependent temporary-registry checksums matching the new archives.
- `cargo publish --dry-run --locked --allow-dirty -p kairo-ecs-types` exited 0
  and explicitly aborted upload due to dry-run mode. The equivalent rng dry run
  exited 101 because `kairo-ecs-types` was unavailable on crates.io. This is a
  dependency/readiness result, not a registry publication or owner check.
- The verified archives have these SHA-256 values:

| Crate | Archive SHA-256 |
| --- | --- |
| types 0.0.0 | `37013838ff16d6abbd8be98c416a68383fa8faf1df61eb13396bc53f8b383210` |
| rng 0.0.0 | `f1f4348ad0459de8b2336a13b604e6353db627fd4d687dbcd3f0ce79cc4a0eb0` |
| core 0.0.0 | `7d9bed0194a9ec64d31050d71eea0bfe06c6b7ad380c6a08aa3ef22f3c0f1aad` |
| state 0.0.0 | `76d795b7d8d8844dd3b671eeccea502d4b3491e6671dcee2c5b1f21a0bc83862` |
| abm 0.1.0 | `200c0d6a44d7430b710f0089c2e35eb0b0cb6a60c9c712fab0c9078426ff4b9c` |
| des 0.1.0 | `3caf99f3d9e1981d27df56f130111944fc4978ab4f2f9dd42d142950d8a2034d` |

  These are dirty-worktree, local temporary-registry artifacts, not release
  bytes or future published checksums. Logs and archives are in the owned
  `target/crate-license-readiness/` directory. The archive inspectors and
  hash-bound context are retained privately in
  `/Users/doughnut/.codex/kairos-crate-license-attempt-20261116/`.

## Review and next operation

The bounded review checked archive members, exact text bytes, normalized
license declarations, unchanged source files and dependency graphs, and the
temporary-registry checksum chain. It found no remaining issue in this local
license-copy correction. It did not qualify every Kairos package, choose a
release license or version, establish account entitlement, run hosted CI, or
accept a release.

At integration, the Kairos owner must preflight this exact source packet and
rerun clean-commit packaging and the appropriate release gates. After actual
provider versions and artifacts are accepted and available on crates.io, the
Innovate integrator can replace the five Git pins, refresh the lock, test the
installed consumer and run its audit/dry-run gates. The Innovate publishing
track remains open; no registry, source pin or shared track status was changed.
