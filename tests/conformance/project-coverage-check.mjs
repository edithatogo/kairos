import assert from 'node:assert/strict';
import { compareCoverage, coverageTotals, recoveryJobs, requireEquivalentSource, requireIdenticalCoverage,
  requireNativeBaselineJobs, requireSourceEquivalentJobs, requireSourceEquivalentReports,
  selectBaselineArtifact, selectBaselineRun } from '../../scripts/validation/check-project-coverage.mjs';

function report(hits) {
  return `SF:crates/example/src/lib.rs\n${hits.map((hit, i) => `DA:${i + 1},${hit}`).join('\n')}\nLF:${hits.length}\nLH:${hits.filter((hit) => hit > 0).length}\nend_of_record\n`;
}
assert.equal(compareCoverage(report([1, 0]), report([1, 0])).status, 'pass');
assert.equal(compareCoverage(report([1, 0]), report([1, 1])).status, 'pass');
assert.equal(compareCoverage(report([1, 1]), report([1, 0])).status, 'failure');
assert.equal(compareCoverage(report([1, 1]), report([1, 1, 0])).status, 'failure');
// A regression smaller than the provider's two-decimal display still fails.
const tiny = Array(40001).fill(1);
assert.equal(compareCoverage(report(tiny), report([...tiny.slice(1), 0])).status, 'failure');
for (const invalid of ['', 'SF:x\nLF:0\nLH:0\nend_of_record', report([1]).replace('LH:1', 'LH:2'),
  report([1]).replace('LF:1', 'LF:0'), report([1]).replace('end_of_record', ''),
  report([1]).replace('DA:1,1', 'DA:1,-1'), report([1]).replace('DA:1,1', 'DA:1,1\nDA:1,1'),
  report([1]) + report([1]), report([1]).replace('LF:1', 'LF:NaN'), report([1]).replace('DA:1,1', 'DA:0,1')]) {
  assert.throws(() => coverageTotals(invalid));
}
assert.deepEqual(coverageTotals(report([1]).replace('LF:1', 'LF:2')),
  { files: 1, found: 1, hit: 1, percentage: 100 }, 'DA source lines define the provider-equivalent denominator');
const sha = 'a'.repeat(40);
const repository = { id: 42, full_name: 'owner/repo' };
const run = { id: 123, head_sha: sha, event: 'push', head_branch: 'main', status: 'completed',
  conclusion: 'success', path: '.github/workflows/ci-core.yml', repository, head_repository: repository };
assert.equal(selectBaselineRun([run], 'owner/repo', sha), run);
const activeRun = { ...run, id: run.id + 1, status: 'in_progress', conclusion: null };
assert.equal(selectBaselineRun([activeRun, run], 'owner/repo', sha), run);
for (const change of [{ head_sha: 'b'.repeat(40) }, { event: 'pull_request' }, { head_branch: 'other' },
  { conclusion: 'cancelled' }, { status: 'in_progress' }, { path: '.github/workflows/other.yml' },
  { head_repository: { full_name: 'attacker/repo' } }, { repository: { full_name: 'attacker/repo' } }]) {
  assert.throws(() => selectBaselineRun([{ ...run, ...change }], 'owner/repo', sha));
}
assert.throws(() => selectBaselineRun([], 'owner/repo', sha));
assert.equal(selectBaselineRun([{ ...run, conclusion: 'failure' }], 'owner/repo', sha).id, run.id);
const jobs = ['Classify Rust changes', 'Rust core quality', 'Rust 1.99.1 verification',
  'Rust 1.99.1 workspace checks', 'Rust 1.99.1 WebAssembly check', 'Rust project coverage']
  .map(name => ({ name, head_sha: sha, status: 'completed', conclusion: 'success' }));
assert.equal(requireNativeBaselineJobs([...jobs, { name: 'Codecov OIDC upload', conclusion: 'failure' }], sha).length, 6);
for (const name of jobs.map(job => job.name)) {
  for (const change of [{ conclusion: 'failure' }, { conclusion: 'skipped' }, { status: 'in_progress' }, { head_sha: 'wrong' }]) {
    assert.throws(() => requireNativeBaselineJobs(jobs.map(job => job.name === name ? { ...job, ...change } : job), sha));
  }
  assert.throws(() => requireNativeBaselineJobs(jobs.filter(job => job.name !== name), sha));
}
const pinnedRun = { id: 41295426677, run_attempt: 1 };
const pinnedJobs = jobs.map(job => ({ ...job, head_sha: '615b2e17cf97f39d1090b591061f193b2faf4cb3',
  conclusion: ['Rust core quality', 'Rust project coverage'].includes(job.name) ? 'failure' : 'success' }));
assert.equal(recoveryJobs(pinnedRun, pinnedJobs).length, 6);
assert.throws(() => recoveryJobs({ ...pinnedRun, run_attempt: 2 }, pinnedJobs));
assert.throws(() => recoveryJobs({ ...pinnedRun, id: 1 }, pinnedJobs));
for (const job of pinnedJobs) {
  assert.throws(() => recoveryJobs(pinnedRun, pinnedJobs.filter(other => other !== job)));
  assert.throws(() => recoveryJobs(pinnedRun, [...pinnedJobs, job]));
  assert.throws(() => recoveryJobs(pinnedRun, pinnedJobs.map(other => other === job ? { ...job, conclusion: 'skipped' } : other)));
}
// Recovery is always exact-SHA/run/attempt only. No failed producer is eligible.
for (const [currentRecoverySha, id] of [
  ['03f038a48cac450a5ec9ee0723bc9360786d539a', 43597595767],
  ['a17258a7e837cdfd5db493d7de024e8fa11bf66a', 51979279360],
]) {
  const currentRecoveryRun = { id, run_attempt: 1 };
  const currentRecoveryJobs = jobs.map(job => ({ ...job, head_sha: currentRecoverySha,
    conclusion: ['Rust core quality', 'Rust project coverage'].includes(job.name) ? 'failure' : 'success' }));
  assert.equal(recoveryJobs(currentRecoveryRun, currentRecoveryJobs, currentRecoverySha).length, 6);
  assert.throws(() => requireNativeBaselineJobs(currentRecoveryJobs, currentRecoverySha));
  for (const otherSha of [sha, '615b2e17cf97f39d1090b591061f193b2faf4cb3', 'b'.repeat(40)]) {
    assert.throws(() => recoveryJobs(currentRecoveryRun, currentRecoveryJobs, otherSha));
  }
  for (const runChange of [{ id: 41295426677 }, { id: 1 }, { run_attempt: 2 }, { run_attempt: undefined }]) {
    assert.throws(() => recoveryJobs({ ...currentRecoveryRun, ...runChange }, currentRecoveryJobs, currentRecoverySha));
  }
  for (const job of currentRecoveryJobs) {
    assert.throws(() => recoveryJobs(currentRecoveryRun, currentRecoveryJobs.filter(other => other !== job), currentRecoverySha));
    assert.throws(() => recoveryJobs(currentRecoveryRun, [...currentRecoveryJobs, job], currentRecoverySha));
    for (const change of [{ status: 'in_progress' }, { head_sha: sha }, { conclusion: 'skipped' },
      { conclusion: job.conclusion === 'success' ? 'failure' : 'success' }]) {
      assert.throws(() => recoveryJobs(currentRecoveryRun,
        currentRecoveryJobs.map(other => other === job ? { ...job, ...change } : other), currentRecoverySha));
    }
  }
}
const bootstrap = 'd1ab2e5d0f5d79e29dc54dea89b8fa2a2ad61482';
assert.equal(requireNativeBaselineJobs(jobs.filter(job => job.name !== 'Rust project coverage')
  .map(job => ({ ...job, head_sha: bootstrap })), bootstrap).length, 5);
const artifact = { id: 321, name: 'rust-coverage', expired: false, digest: `sha256:${'c'.repeat(64)}`,
  workflow_run: { id: 123, head_sha: sha, head_branch: 'main', repository_id: 42, head_repository_id: 42 } };
assert.equal(selectBaselineArtifact([artifact], run, sha), artifact);
for (const change of [{ expired: true }, { digest: null }, { workflow_run: { ...artifact.workflow_run, id: 999 } },
  { workflow_run: { ...artifact.workflow_run, head_sha: 'b'.repeat(40) } },
  { workflow_run: { ...artifact.workflow_run, head_repository_id: 999 } }]) {
  assert.throws(() => selectBaselineArtifact([{ ...artifact, ...change }], run, sha));
}
assert.throws(() => selectBaselineArtifact([], run, sha));
assert.throws(() => selectBaselineArtifact([artifact, artifact], run, sha));

// The new case imports measurement trust from a successful direct parent. It
// must not convert the observed base producer/security failure into success.
const exactBase = 'a81f5a3a9e74ae178c296235103c81e314623693';
const exactAnchor = '5562bbfc2da9a0149c94de60ace847809ebc103a';
const exactRepository = { id: 1229600990, full_name: 'edithatogo/kairos' };
const exactBaseRun = { ...run, id: 50306682766, head_sha: exactBase, run_attempt: 1,
  conclusion: 'failure', repository: exactRepository, head_repository: exactRepository };
const exactAnchorRun = { ...exactBaseRun, id: 45902140108, head_sha: exactAnchor, conclusion: 'success' };
const jobNames = ['Classify Rust changes', 'Rust 1.99.1 verification', 'Rust 1.99.1 workspace checks',
  'Rust 1.99.1 WebAssembly check', 'Rust project coverage', 'Rust core quality', 'Codecov OIDC upload'];
const baseIds = [155174136499, 155174462433, 155174462334, 155174462385, 155185462760, 155185460004, 155185575295];
const anchorIds = [140190214177, 140190261483, 140190261467, 140190261501, 140195671969, 140195801957, 140195829089];
const baseConclusions = ['success', 'failure', 'success', 'success', 'skipped', 'failure', 'skipped'];
const stepNames = ['Set up job', 'Run actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
  'Install current stable Rust 1.99.1', 'Run Swatinem/rust-cache@d1527c8f67ef9af357290475d4af4b0fab8f12e0',
  'Install pinned cargo tools', 'Install native MPI build prerequisites',
  'Prepare pinned HDF5 library and independent reader', 'Prepare pinned ADIOS2 library and independent reader',
  'Prepare pinned ONNX Runtime library', 'Verify workspace readiness', 'Format', 'Clippy',
  'Reclaim non-coverage build artifacts', 'Workspace tests and core coverage',
  'Capture runner resources after coverage', 'Native MPI API exchange on two and four ranks',
  'Preserve coverage report', 'Doctests', 'Docs', 'Dependency policy',
  'Post Run Swatinem/rust-cache@d1527c8f67ef9af357290475d4af4b0fab8f12e0',
  'Post Run actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1', 'Complete job'];
const nativeSteps = stepNames.map((name, index) => ({ name, number: index < 20 ? index + 1 : index + 19,
  status: 'completed', conclusion: index === 19 ? 'failure' : index === 20 ? 'skipped' : 'success' }));
const exactBaseJobs = jobNames.map((name, index) => ({ name, id: baseIds[index], run_id: exactBaseRun.id,
  run_attempt: 1, head_sha: exactBase, status: 'completed', conclusion: baseConclusions[index],
  steps: index === 1 ? nativeSteps : [] }));
const exactAnchorJobs = jobNames.map((name, index) => ({ name, id: anchorIds[index], run_id: exactAnchorRun.id,
  run_attempt: 1, head_sha: exactAnchor, status: 'completed', conclusion: 'success' }));
const qualifyJobs = (baseRun = exactBaseRun, baseJobs = exactBaseJobs, anchorRun = exactAnchorRun, anchorJobs = exactAnchorJobs) =>
  requireSourceEquivalentJobs(baseRun, baseJobs, anchorRun, anchorJobs);
const observations = qualifyJobs();
assert.equal(observations.base.find(job => job.name === 'Rust 1.99.1 verification').conclusion, 'failure');
assert.equal(observations.base.find(job => job.name === 'Rust project coverage').conclusion, 'skipped');
assert.equal(observations.base.find(job => job.name === 'Rust core quality').conclusion, 'failure');
assert.equal(observations.anchor.every(job => job.conclusion === 'success'), true);
assert.throws(() => requireNativeBaselineJobs(exactBaseJobs, exactBase));
assert.throws(() => recoveryJobs(exactBaseRun, exactBaseJobs, exactBase));
let rejectionChecks = 0;
function rejects(fn) { assert.throws(fn); rejectionChecks += 1; }
for (const anchor of [false, true]) {
  for (const change of [{ id: 1 }, { run_attempt: 2 }, { run_attempt: undefined }, { head_sha: sha },
    { status: 'in_progress' }, { event: 'pull_request' }, { head_branch: 'other' }, { path: 'other.yml' },
    { conclusion: anchor ? 'failure' : 'success' }, { repository: { ...exactRepository, id: 42 } },
    { head_repository: { ...exactRepository, full_name: 'other/repo' } }]) {
    rejects(() => anchor ? qualifyJobs(exactBaseRun, exactBaseJobs, { ...exactAnchorRun, ...change })
      : qualifyJobs({ ...exactBaseRun, ...change }));
  }
  const selected = anchor ? exactAnchorJobs : exactBaseJobs;
  const changedJobs = (value) => anchor ? qualifyJobs(exactBaseRun, exactBaseJobs, exactAnchorRun, value)
    : qualifyJobs(exactBaseRun, value);
  for (const job of selected) {
    rejects(() => changedJobs(selected.filter(other => other !== job)));
    rejects(() => changedJobs([...selected, job]));
    for (const change of [{ id: 1 }, { run_id: 1 }, { run_attempt: 2 }, { head_sha: sha },
      { status: 'in_progress' }, { conclusion: job.conclusion === 'success' ? 'failure' : 'success' }]) {
      rejects(() => changedJobs(selected.map(other => other === job ? { ...job, ...change } : other)));
    }
  }
}
const changedSteps = steps => qualifyJobs(exactBaseRun, exactBaseJobs.map(job => job.steps === nativeSteps ? { ...job, steps } : job));
for (const step of nativeSteps) {
  rejects(() => changedSteps(nativeSteps.filter(other => other !== step)));
  rejects(() => changedSteps([...nativeSteps, step]));
  for (const change of [{ name: 'Unexpected step' }, { number: 0 }, { status: 'in_progress' },
    { conclusion: step.conclusion === 'success' ? 'failure' : 'success' }]) {
    rejects(() => changedSteps(nativeSteps.map(other => other === step ? { ...step, ...change } : other)));
  }
}

const baseCommit = { sha: exactBase, tree: { sha: 'a6b54d46d3b6ba0e728f17a32536538e858e0594' }, parents: [{ sha: exactAnchor }] };
const anchorCommit = { sha: exactAnchor, tree: { sha: '70c923841f22d9ac8af59e70e5bcecfca8e78a18' },
  parents: [{ sha: '631024c20a9b74463016ca0eca24cee459efabed' }] };
const differences = [
  ['templates', '040000', 'tree', 'b855d0ddb7cabbd13bd5d57482be2b18b4edaf3d', '68e45a9ddeced4435ebb343fb6ad85c9312fe836'],
  ['templates/bindings', '040000', 'tree', '659e0cb7315818dbb36f98ef7b5c3db15bdb5978', '200127fe50e69e1073b8ba249cdd97986b6435b1'],
  ['templates/bindings/typescript', '040000', 'tree', '9e75ea9042074a0a43414f4e090774dd377f0f1c', '6dd3bf3404665232599c64cd759ed142312ecef6'],
  ['templates/bindings/typescript/package.json', '100644', 'blob', '06bfe046bbeaefdde567607d2d257c964c07f9ae', '6b531b9daa1b7682b768f3b80591d6110da9fedf'],
];
// Fill the otherwise unchanged synthetic API inventory. Live qualification
// separately uses both complete 4,123-entry GitHub trees and downloaded ZIPs.
const unchanged = Array.from({ length: 4119 }, (_, index) => ({ path: `unchanged/${index}.rs`, mode: '100644', type: 'blob', sha }));
const treeFixture = (commit, side) => ({ sha: commit.tree.sha, truncated: false,
  tree: [...unchanged, ...differences.map(([path, mode, type, before, after]) => ({ path, mode, type, sha: side === 'base' ? after : before }))] });
const baseTree = treeFixture(baseCommit, 'base');
const anchorTree = treeFixture(anchorCommit, 'anchor');
const qualifySource = (bc = baseCommit, bt = baseTree, ac = anchorCommit, at = anchorTree) => requireEquivalentSource(bc, bt, ac, at);
assert.deepEqual(qualifySource().changedPaths, differences.map(([path]) => path).sort());
for (const anchor of [false, true]) {
  for (const change of [{ sha }, { tree: { sha } }, { parents: [] }, { parents: [{ sha }] },
    { parents: [{ sha: exactAnchor }, { sha }] }]) {
    rejects(() => anchor ? qualifySource(baseCommit, baseTree, { ...anchorCommit, ...change })
      : qualifySource({ ...baseCommit, ...change }));
  }
  const tree = anchor ? anchorTree : baseTree;
  const changedTree = value => anchor ? qualifySource(baseCommit, baseTree, anchorCommit, value)
    : qualifySource(baseCommit, value);
  for (const change of [{ sha }, { truncated: true }, { truncated: undefined }, { tree: [] },
    { tree: tree.tree.slice(1) }, { tree: [...tree.tree, { path: 'extra.rs', mode: '100644', type: 'blob', sha }] },
    { tree: [tree.tree[1], ...tree.tree.slice(1)] },
    { tree: [{ ...tree.tree[0], path: 'replaced.rs' }, ...tree.tree.slice(1)] },
    { tree: [{ ...tree.tree[0], mode: '100755' }, ...tree.tree.slice(1)] },
    { tree: [{ ...tree.tree[0], type: 'tree' }, ...tree.tree.slice(1)] },
    { tree: [{ ...tree.tree[0], sha: 'f'.repeat(40) }, ...tree.tree.slice(1)] }]) {
    rejects(() => changedTree({ ...tree, ...change }));
  }
  for (const [path] of differences) {
    rejects(() => changedTree({ ...tree, tree: tree.tree.map(entry => entry.path === path ? { ...entry, sha } : entry) }));
  }
}

assert.equal(requireIdenticalCoverage(report([1, 0]), report([27, 0])).status, 'identical');
for (const changed of [report([0, 1]), report([1, 0]).replace('example', 'other'),
  report([1, 0]).replace('DA:2,0', 'DA:3,0'), report([1, 0, 0]), '', report([1, 0]).replace('end_of_record', '')]) {
  rejects(() => requireIdenticalCoverage(report([1, 0]), changed));
}
// Pin checks reject altered artifact/run identities and cannot qualify an
// empty report, even when its metadata otherwise names the reviewed artifacts.
const pinnedBaseReport = { runId: 50306682766, artifactId: 17232173773,
  archiveDigest: 'sha256:ec2114062cc3efd6dff179f35c304b9dc742a02dd26591cd1969023d514a9713', text: '' };
const pinnedAnchorReport = { runId: 45902140108, artifactId: 15156459176,
  archiveDigest: 'sha256:32ab20053924c30bd01f199c1f6aa5059475353879f31c756a303fc0812572e8', text: '' };
rejects(() => requireSourceEquivalentReports(pinnedBaseReport, pinnedAnchorReport));
for (const change of [{ runId: 1 }, { artifactId: 1 }, { archiveDigest: `sha256:${'f'.repeat(64)}` }]) {
  rejects(() => requireSourceEquivalentReports({ ...pinnedBaseReport, ...change }, pinnedAnchorReport));
}
console.log(`Source-equivalent anchor qualification: ${rejectionChecks} rejection checks passed`);
console.log('Project coverage comparison and trusted-baseline negative checks passed');
