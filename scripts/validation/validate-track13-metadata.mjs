#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const TRACK_13_PATH = 'conductor/tracks/13-ci-cd-quality-supply-chain';
const VALIDATOR_COMMAND = 'node scripts/validation/validate-track13-metadata.mjs';

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function pathOf(relativePath) {
  return join(ROOT, relativePath);
}

function exists(relativePath) {
  return existsSync(pathOf(relativePath));
}

function read(relativePath) {
  const absolutePath = pathOf(relativePath);
  assert(existsSync(absolutePath), `Missing required file: ${relativePath}`);
  return readFileSync(absolutePath, 'utf8');
}

function parseScalar(rawValue) {
  const value = rawValue.trim();
  if (value === '[]') return [];

  const inlineList = value.match(/^\[(.*)\]$/);
  if (inlineList) {
    const body = inlineList[1].trim();
    if (!body) return [];
    return body.split(',').map((entry) => entry.trim().replace(/^["']|["']$/g, ''));
  }

  return value.replace(/^["']|["']$/g, '');
}

function parseTracksYaml(text) {
  const result = {
    schemaVersion: null,
    lastVerified: null,
    statusVocabulary: [],
    tracks: [],
  };

  let section = null;
  let currentTrack = null;
  let pendingListKey = null;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/\s+$/, '');

    const rootScalar = line.match(/^([A-Za-z0-9_]+):\s*(.+)\s*$/);
    if (rootScalar) {
      section = null;
      pendingListKey = null;
      if (rootScalar[1] === 'schema_version') result.schemaVersion = parseScalar(rootScalar[2]);
      if (rootScalar[1] === 'last_verified') result.lastVerified = parseScalar(rootScalar[2]);
      continue;
    }

    const rootSection = line.match(/^([A-Za-z0-9_]+):\s*$/);
    if (rootSection) {
      section = rootSection[1];
      pendingListKey = null;
      continue;
    }

    if (section === 'status_vocabulary') {
      const status = line.match(/^\s+-\s+(.+?)\s*$/);
      if (status) result.statusVocabulary.push(parseScalar(status[1]));
      continue;
    }

    if (section !== 'tracks') continue;

    const firstField = line.match(/^\s+-\s+([A-Za-z0-9_]+):\s*(.+?)\s*$/);
    if (firstField) {
      if (currentTrack) result.tracks.push(currentTrack);
      currentTrack = {};
      pendingListKey = null;
      currentTrack[firstField[1]] = parseScalar(firstField[2]);
      continue;
    }

    if (!currentTrack) continue;

    const field = line.match(/^\s{4}([A-Za-z0-9_]+):\s*(.*)\s*$/);
    if (field) {
      const [, key, rawValue] = field;
      const value = rawValue.trim();
      if (value === '') {
        currentTrack[key] = [];
        pendingListKey = key;
      } else {
        currentTrack[key] = parseScalar(value);
        pendingListKey = null;
      }
      continue;
    }

    const listItem = line.match(/^\s{6}-\s+(.+?)\s*$/);
    if (pendingListKey && listItem) {
      currentTrack[pendingListKey].push(parseScalar(listItem[1]));
    }
  }

  if (currentTrack) result.tracks.push(currentTrack);
  return result;
}

function requireTerms(relativePath, terms) {
  const text = read(relativePath);
  for (const term of terms) {
    assert(text.includes(term), `${relativePath} missing required term: ${term}`);
  }
  return text;
}

function forbidTerms(relativePath, terms) {
  const text = read(relativePath);
  for (const term of terms) {
    assert(!text.includes(term), `${relativePath} contains forbidden term: ${term}`);
  }
  return text;
}

function requirePattern(relativePath, pattern, label) {
  const text = read(relativePath);
  assert(pattern.test(text), `${relativePath} missing ${label}`);
  return text;
}

const workflowFiles = readdirSync(pathOf('.github/workflows'))
  .filter((file) => file.endsWith('.yml'))
  .sort();

assert(workflowFiles.length > 0, 'Track 13 must have workflow files under .github/workflows');

for (const workflow of workflowFiles) {
  const relativePath = `.github/workflows/${workflow}`;
  const text = read(relativePath);
  assert(/^name:\s*\S/m.test(text), `${relativePath} missing workflow name`);
  assert(/^on:\s*/m.test(text), `${relativePath} missing event trigger block`);
  assert(/^permissions:\s*/m.test(text), `${relativePath} missing explicit permissions block`);
}

const tracksYaml = read('conductor/tracks.yaml');
const parsed = parseTracksYaml(tracksYaml);

assert(parsed.schemaVersion === '1', 'conductor/tracks.yaml schema_version must be 1');
assert(/^\d{4}-\d{2}-\d{2}$/.test(parsed.lastVerified), 'conductor/tracks.yaml last_verified must be YYYY-MM-DD');

for (const status of ['Planned', 'Spec Approved', 'In Progress', 'In Review', 'Blocked', 'Done', 'Deferred', 'Cancelled']) {
  assert(parsed.statusVocabulary.includes(status), `conductor/tracks.yaml status vocabulary missing: ${status}`);
}

assert(parsed.tracks.length > 0, 'conductor/tracks.yaml must include tracks');
const ids = new Set();
for (const track of parsed.tracks) {
  assert(/^\d{2,3}$/.test(track.id), `Track id must be two or three digits: ${track.id}`);
  assert(!ids.has(track.id), `Duplicate track id: ${track.id}`);
  ids.add(track.id);

  assert(track.name, `Track ${track.id} missing name`);
  assert(parsed.statusVocabulary.includes(track.status), `Track ${track.id} uses unknown status: ${track.status}`);
  assert(track.owner, `Track ${track.id} missing owner`);
  assert(Array.isArray(track.depends_on), `Track ${track.id} depends_on must be a list`);
  assert(Array.isArray(track.owned_paths) && track.owned_paths.length > 0, `Track ${track.id} must declare owned_paths`);
  assert(Array.isArray(track.required_gates) && track.required_gates.length > 0, `Track ${track.id} must declare required_gates`);

  for (const dependency of track.depends_on) {
    assert(dependency !== track.id, `Track ${track.id} cannot depend on itself`);
  }
}

for (const track of parsed.tracks) {
  for (const dependency of track.depends_on) {
    assert(ids.has(dependency), `Track ${track.id} depends on unknown track ${dependency}`);
  }
}

for (let index = 0; index < parsed.tracks.length; index += 1) {
  const expectedId = String(index).padStart(2, '0');
  assert(ids.has(expectedId), `conductor/tracks.yaml missing sequential track id: ${expectedId}`);
}

const track13 = parsed.tracks.find((track) => track.id === '13');
assert(track13, 'conductor/tracks.yaml missing Track 13');
assert(track13.name === 'CI/CD, Code Quality & Supply Chain', 'Track 13 name drifted from CI/CD scope');
assert(track13.owner.includes('ci-agent') && track13.owner.includes('security-agent'), 'Track 13 owner must include ci-agent and security-agent');
assert(track13.depends_on.length === 1 && track13.depends_on[0] === '00', 'Track 13 dependency must remain Track 00 only');

for (const ownedPath of ['.github/', 'deny.toml', 'rust-toolchain.toml']) {
  assert(track13.owned_paths.includes(ownedPath), `Track 13 owned_paths missing ${ownedPath}`);
}

for (const gate of ['workflow-presence', 'cargo-metadata', 'dependency-policy']) {
  assert(track13.required_gates.includes(gate), `Track 13 required_gates missing ${gate}`);
}

for (const file of ['agent-contract.md', 'handoff.md', 'plan.md', 'risk-register.md', 'spec.md', 'test-matrix.md']) {
  assert(exists(`${TRACK_13_PATH}/${file}`), `Track 13 missing ${file}`);
}

for (const workflow of [
  'actions-security.yml',
  'benchmark-smoke.yml',
  'bench-regression.yml',
  'benchmarks.yml',
  'ci-bindings.yml',
  'ci-core.yml',
  'ci-policy.yml',
  'archive-supply-chain-main.yml',
  'ci-skip-guard.yml',
  'code-health.yml',
  'codeql.yml',
  'conformance.yml',
  'dependency-review.yml',
  'docs-link-check.yml',
  'docs-quality.yml',
  'docs.yml',
  'fuzzing.yml',
  'hpc-registry-publish.yml',
  'nightly.yml',
  'package-dry-run.yml',
  'release-attestations.yml',
  'release-drafter.yml',
  'release-plz.yml',
  'release.yml',
  'registry-publish.yml',
  'sbom-attestations.yml',
  'scorecard.yml',
  'secret-scan.yml',
  'syft-linux-qualification.yml',
  'toolchain-check.yml',
  'validate-conductor.yml',
  'workflow-security.yml',
]) {
  assert(exists(`.github/workflows/${workflow}`), `Track 13 workflow evidence missing: ${workflow}`);
}

const ciPolicyText = read('.github/workflows/ci-policy.yml');
const workflowSecurityText = read('.github/workflows/workflow-security.yml');
for (const workflow of workflowFiles) {
  const workflowPath = `.github/workflows/${workflow}`;
  assert(ciPolicyText.includes(workflowPath), `.github/workflows/ci-policy.yml inventory missing ${workflowPath}`);
  assert(
    workflowSecurityText.includes(workflowPath),
    `.github/workflows/workflow-security.yml inventory missing ${workflowPath}`,
  );
}

requireTerms('.github/workflows/ci-core.yml', [
  'taiki-e/install-action@4a76afe23f9e08d2d9550fb56e556444e8611d21',
  'cargo-nextest@0.9.150',
  'cargo-deny@0.20.2',
  'cargo-audit@0.22.2',
  'cargo-llvm-cov@0.9.1',
  'fallback: none',
  'cargo metadata --no-deps --format-version 1',
  'cargo fmt --all --check',
  'cargo deny check advisories bans licenses sources',
  'cargo clippy --workspace --all-targets --all-features -- -D warnings',
  'cargo llvm-cov nextest --workspace --all-features --lcov --output-path lcov.info',
  'node scripts/validation/check-core-coverage.mjs lcov.info',
  'cargo test --doc --workspace --all-features',
  'Rust 1.99.1 workspace checks',
  'cargo +1.99.1 check --workspace --exclude kairo-ecs-wasm --exclude kairo-ecs-arrow --lib --bins --all-features --locked',
  'cargo +1.99.1 check -p kairo-ecs-arrow --lib --locked',
  'Rust 1.99.1 WebAssembly check',
  'cargo +1.99.1 check --locked --manifest-path crates/kairo-ecs-wasm/Cargo.toml --features wasm-export --target wasm32-unknown-unknown',
  'node tests/conformance/classify-rust-ci-changes-check.mjs',
  'name: Classify Rust changes',
  'scripts/validation/classify-rust-ci-changes.mjs',
  "if: needs.changes.outputs.rust == 'true'",
  'needs: [changes, rust-stable, rust-msrv, rust-wasm-msrv, project-coverage]',
  'name: Rust project coverage',
  'node scripts/validation/check-project-coverage.mjs lcov.info',
  'node tests/conformance/project-coverage-check.mjs',
  'test "$PROJECT_COVERAGE_RESULT" = success',
  'test "$PROJECT_COVERAGE_RESULT" = skipped',
  'test "$CHANGES_RESULT" = success',
  'test "$RUST_STABLE_RESULT" = skipped',
  'test "$RUST_MSRV_RESULT" = skipped',
  'test "$RUST_WASM_MSRV_RESULT" = skipped',
  'cargo deny check',
  'cargo audit',
]);

requireTerms('scripts/validation/classify-rust-ci-changes.mjs', [
  "['diff', '--no-renames', '--name-only'",
  "if (eventName === 'push')",
  "console.log('rust=true')",
]);
requireTerms('tests/conformance/ci-rust-change-classifier-check.mjs', [
  'README.md',
  'deleted.rs',
  'include/kairo_ecs.h',
  'schemas/arrow/event_log_v1.schema.json',
]);

forbidTerms('.github/workflows/ci-core.yml', [
  'Rust MSRV 1.76', 'cargo +1.76.0', 'Rust Wasm MSRV 1.77', 'cargo +1.77.0',
]);
forbidTerms('.github/workflows/nightly.yml', [
  'rustup toolchain install nightly', 'cargo +nightly miri', 'cargo +nightly test -Z miri',
]);
forbidTerms('.github/workflows/fuzzing.yml', [
  'rustup toolchain install nightly', 'cargo install cargo-fuzz', 'cargo +nightly fuzz',
]);
requireTerms('.github/workflows/nightly.yml', [
  'Rust 1.99.1 benchmarks (Miri UNVERIFIED)', 'cargo +1.99.1 bench --workspace',
  'Miri analysis: UNVERIFIED',
]);
requireTerms('.github/workflows/fuzzing.yml', [
  'Run coverage-guided scheduler fuzz', '-Cpasses=sancov-module',
  '-Cllvm-args=-sanitizer-coverage-inline-8bit-counters',
  '--manifest-path fuzz/Cargo.toml', '-runs=20000', '-max_total_time=60',
  '-rss_limit_mb=2048', 'final > initial', 'Scheduler sanitizer analysis: UNVERIFIED',
]);

requireTerms('codecov.yml', [
  'coverage:',
  'status:',
  'project:',
  'target: auto',
  'threshold: 0%',
  '- rust-core',
]);

requireTerms('.github/workflows/ci-policy.yml', [
  'Required CI files are present',
  'Workflow consistency policy',
  'renovate.json',
  'cargo metadata --no-deps --format-version 1',
  '.github/workflows/validate-conductor.yml',
  '.github/workflows/scorecard.yml',
  '.github/workflows/secret-scan.yml',
  '.github/workflows/codeql.yml',
  '.github/workflows/sbom-attestations.yml',
]);

requireTerms('.github/workflows/ci-bindings.yml', [
  'python -m pip install --require-hashes -r scripts/bootstrap-python-tools.lock',
  "python -m pip install --no-deps --no-build-isolation -e '.[test]'",
  'ruff check .',
  'python -m unittest discover -s tests -p test_syft_installation_receipt.py -v',
]);
requireTerms('bindings/python/pyproject.toml', ['ruff==0.17.3']);
requireTerms('scripts/validation/check-core-coverage.mjs', ['kairo-ecs-core/src/', '90']);

requirePattern('.github/workflows/dependency-review.yml', /fail-on-severity:\s*high/, 'high-severity dependency review gate');
requirePattern(
  '.github/workflows/ci-core.yml',
  /codecov:[\s\S]*?steps:[\s\S]*?actions\/checkout@[0-9a-f]{40}[\s\S]*?persist-credentials: false[\s\S]*?actions\/download-artifact@/,
  'Codecov upload job checks out its configuration before downloading coverage',
);
requirePattern('deny.toml', /wildcards\s*=\s*"deny"/, 'wildcard dependency denial');
requirePattern('deny.toml', /unknown-registry\s*=\s*"deny"/, 'unknown registry denial');
requirePattern('deny.toml', /unknown-git\s*=\s*"deny"/, 'unknown git source denial');

requireTerms('.github/workflows/conformance.yml', [
  'node tests/conformance/track07_13_hardening_check.mjs',
  'node tests/conformance/track12_20_evidence_check.mjs',
  'conductor/tracks/13-ci-cd-quality-supply-chain/**',
]);

requireTerms('.github/workflows/secret-scan.yml', [
  'edithatogo/repository-standards/.github/actions/privacy-secrets@',
]);

requireTerms('.github/workflows/codeql.yml', [
  'github/codeql-action/init@',
  'github/codeql-action/analyze@',
]);

requireTerms('.github/workflows/scorecard.yml', [
  'actions/checkout@',
  'ossf/scorecard-action@',
  'github/codeql-action/upload-sarif@',
]);

// A processed SARIF upload must precede the immutable shared enforcement action.
for (const workflow of ['codeql', 'scorecard']) {
  const text = read(`.github/workflows/${workflow}.yml`);
  assert(/github\/codeql-action\/(?:analyze|upload-sarif)@[0-9a-f]{40}[\s\S]*?wait-for-processing: true[\s\S]*?uses: edithatogo\/\.github\/\.github\/actions\/code-scanning-gate@[0-9a-f]{40}[\s\S]*?timeout-seconds: ["']0["']/.test(text),
    `${workflow} must process SARIF before its SHA-pinned shared scanning gate`);
}

requireTerms('.github/workflows/sbom-attestations.yml', [
  'attestations: write',
  'sbom.spdx.json',
]);

requireTerms('.github/workflows/validate-conductor.yml', [
  'ubuntu-latest',
  'windows-latest',
  'fail-fast: false',
  'conductor/**',
  '.github/workflows/**',
  'scripts/validation/**',
  'deny.toml',
  'rust-toolchain.toml',
  VALIDATOR_COMMAND,
]);

requireTerms(`${TRACK_13_PATH}/test-matrix.md`, [
  VALIDATOR_COMMAND,
  'workflow-presence',
  'cargo-metadata',
  'dependency-policy',
]);

console.log(JSON.stringify({
  status: 'ok',
  validator: 'scripts/validation/validate-track13-metadata.mjs',
  checked_tracks: parsed.tracks.length,
  track13_required_gates: track13.required_gates,
}, null, 2));
