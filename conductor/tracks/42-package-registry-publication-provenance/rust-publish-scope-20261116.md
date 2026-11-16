# Rust publication scope and version guard

- Owner: Codex chat `01a1e3d8-fb04-7010-a038-2a5478662a5d`.
- Worktree: `/Users/doughnut/.codex/worktrees/kairos-publish-scope/kairos`.
- Branch: `codex/kairos-publish-scope`; base
  `a1f6283575ad26918230adc122a99b5c08fc4da3`.
- Bounded issue: the existing Rust release helper accepts a requested version
  but invokes `cargo publish --workspace` without validating that version or
  selecting a package. A simulated Cargo executable confirmed that behavior.
  Require one explicit workspace crate and exact version before any Rust
  publish or dry-run command; keep the existing protected release gates.
- Allowed source paths: `scripts/release/publish-registry.mjs`,
  `.github/workflows/registry-publish.yml`,
  `packaging/publication-registry-manifest.json`,
  `scripts/validation/validate-publication-readiness.mjs`,
  `tests/test_publish_registry_rust.mjs`, and this handoff.
  `target/publish-scope/` is the only owned ignored repository output.
- Kairos PR #395 also edits the workflow, adding runner hardening in its job
  steps. The integrator must preflight and preserve both changes; this packet
  does not own that PR or shared promotion.
- Native scope: source and mocked release-command tests, plus local dry-run
  qualification only. No public package upload, registry credential change,
  release, or Innovate pin promotion is authorized by this packet.

## Finding and correction

The original helper accepted requested version `9.8.7` in a simulated publish
and invoked only `cargo publish --workspace`. At the inspected base, 26
workspace members were eligible according to their manifest publish setting,
including four direct/transitive dependencies at `0.0.0` and other crates at
`0.1.0`. The simulated Cargo executable performed no registry operation.

The corrected helper obtains locked Cargo workspace metadata, requires exactly
one named workspace package, rejects packages not publishable to crates.io,
and checks its actual version against the requested version before invoking
`cargo publish --locked --package <name> --registry crates-io`. Dry-run uses the
same selection plus `--dry-run`. The workflow supplies the package input and
runs the new mocked-command tests as part of its existing preflight. The
publication manifest and validator now describe and enforce that scope. The
existing main-branch, environment, health and other release controls remain.

This guards the Rust lane only. Selecting ecosystem `all` still selects the
other existing publication lanes; select `rust` for a Rust-only operation.
Multiple Rust packages require separate deliberately scoped invocations after
their dependencies and release gates are satisfied.

## Verification and review

- Actual runtimes: Node `26.13.1`, Cargo/Rust `1.99.1`, repo-local Python
  `3.15.2`. Before the correction, all 6 initial mocked tests failed. After
  review added restricted-registry, metadata-failure and policy-gate cases,
  `node --test tests/test_publish_registry_rust.mjs` passed all 8 tests with
  none skipped. Tests use a local simulated Cargo and do not publish.
- `actionlint .github/workflows/registry-publish.yml`,
  `node scripts/validation/validate-publication-readiness.mjs`,
  `node scripts/validation/validate-code-health.mjs`,
  `.venv/bin/python packaging/scripts/build_release_manifest.py --check`, and
  `git diff --check` passed. The manifest check covered 36 package manifests;
  these local structural checks are not hosted release acceptance.
- With real Cargo and the corrected helper, the targeted types `0.0.0` dry run
  exited 0 and explicitly aborted upload. The targeted rng dry run exited 1
  because the types crate was not in the public registry. This source branch
  predates the separate license fix, so its dry-run artifact is not a release
  candidate. Logs are in `target/publish-scope/`.
- The separate license packet is Kairos commit
  `11ac5b528487d112e2910df4e29774406236c6ba`. At that clean commit, Cargo
  packaged and compiled all six crates together, and an archive inspection
  verified both exact license texts and 13 local-registry dependency checks.
  Its local receipt is
  `/Users/doughnut/.codex/worktrees/kairos-crate-license-readiness/kairos/target/crate-license-readiness/clean-commit-receipt.json`
  with SHA-256
  `508af4d7fdc9520be3ae45e783366baaf7b8dc60cf664d05fe065c3fe7d07d19`.
  After the independent checks, the license packet was cherry-picked into the
  local release-scope branch as `1e4289537ae339c33137eb1ea63e0c150e316673`
  following a read-only preflight with no path overlaps or staged deletions.
  Combined clean-source checks must be recorded against their actual head.
- Source SHA-256 values at this review: helper
  `1bc25ebfc6f96b138e3eb4c2bf573f0bf642368ad951587edab11e1ee263e44c`;
  workflow `c1576e08d855c57ae965cf6ac0be6aa9eb243bf69dad081d476dc655395d6aeb`;
  tests `372539d342ea9798f7b88c9850e1d197b1dc7707ac6e5844e10cec62b64e53fc`.

## Remaining work and integration handoff

The combined candidate remains local, with no hosted CI or public registry
writes. Before promotion, the integrator must repeat exact-range preflight,
reconcile workflow overlap with PR #395, and rerun the applicable gates on the
actual integrated source. The six crates are not publicly available, release
versions and the Apache project-code declaration remain to be reconciled, and registry-owner and
release acceptance evidence is absent. Innovate's five Git pins and transitive
state dependency cannot be switched or qualified until accepted provider
artifacts are actually available. The Innovate track remains open.
