#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const MAX_BYTES = 64 * 1024 * 1024;
const integer = (text) => {
  if (!/^\d+$/.test(text) || !Number.isSafeInteger(Number(text))) throw new Error('Invalid LCOV integer');
  return Number(text);
};

// The rust-core upload flag labels the entire workspace LCOV report, not just
// kairo-ecs-core. Compare that same complete report without rounded percentages.
function coverageEvidence(text) {
  if (Buffer.byteLength(text) > MAX_BYTES) throw new Error('LCOV exceeds size limit');
  let record = null;
  let found = 0;
  let hit = 0;
  const files = new Set();
  const sources = [];
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('SF:')) {
      if (record || !line.slice(3).trim()) throw new Error('Invalid LCOV source record');
      const source = line.slice(3).replaceAll('\\', '/');
      if (files.has(source)) throw new Error('Duplicate LCOV source');
      files.add(source);
      record = { source, lines: new Map(), found: null, hit: null };
    } else if (line.startsWith('DA:')) {
      if (!record) throw new Error('DA outside source record');
      const fields = line.slice(3).split(',');
      if (fields.length < 2 || fields.length > 3) throw new Error('Invalid DA entry');
      const number = integer(fields[0]);
      if (!number || record.lines.has(number)) throw new Error('Duplicate/invalid source line');
      record.lines.set(number, integer(fields[1]));
    } else if (line.startsWith('LF:') || line.startsWith('LH:')) {
      const key = line.startsWith('LF:') ? 'found' : 'hit';
      if (!record || record[key] !== null) throw new Error('Invalid LCOV totals');
      record[key] = integer(line.slice(3));
    } else if (line === 'end_of_record') {
      if (!record || record.found === null || record.hit === null || record.hit > record.found
          || record.found < record.lines.size || (!record.lines.size && record.found !== 0)) {
        throw new Error('Missing or inconsistent LCOV line totals');
      }
      // LLVM summary counts include macro/instantiation effects and can differ
      // from the unique source DA entries. Codecov's line metric uses DA; using
      // LF/LH here would silently change the project gate's denominator.
      found += record.lines.size;
      hit += [...record.lines.values()].filter((count) => count > 0).length;
      if (!Number.isSafeInteger(found) || !Number.isSafeInteger(hit)) throw new Error('LCOV total overflow');
      sources.push([record.source, [...record.lines].sort(([a], [b]) => a - b)
        .map(([line, count]) => [line, count > 0])]);
      record = null;
    }
  }
  if (record || !files.size || !found) throw new Error('Empty or truncated LCOV report');
  sources.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  return { totals: { files: files.size, found, hit, percentage: 100 * hit / found }, sources };
}

export function coverageTotals(text) {
  return coverageEvidence(text).totals;
}

export function requireIdenticalCoverage(anchorText, baseText) {
  const anchor = coverageEvidence(anchorText);
  const base = coverageEvidence(baseText);
  const identity = JSON.stringify(anchor.sources);
  if (identity !== JSON.stringify(base.sources)) throw new Error('Exact base coverage differs from qualified source-equivalent anchor');
  return { status: 'identical', ...base.totals,
    lineMapSha256: createHash('sha256').update(identity).digest('hex') };
}

export function compareCoverage(baseText, candidateText) {
  const base = coverageTotals(baseText);
  const candidate = coverageTotals(candidateText);
  const pass = BigInt(candidate.hit) * BigInt(base.found) >= BigInt(base.hit) * BigInt(candidate.found);
  return { base, candidate, thresholdPercentagePoints: 0, status: pass ? 'pass' : 'failure' };
}

export function selectBaselineRun(runs, repository, sha) {
  const eligible = runs.filter((run) => run.head_sha === sha && run.event === 'push'
    && run.head_branch === 'main' && run.status === 'completed'
    && ['success', 'failure'].includes(run.conclusion)
    && run.path === '.github/workflows/ci-core.yml'
    && run.repository?.full_name === repository && run.head_repository?.full_name === repository);
  eligible.sort((a, b) => b.id - a.id);
  if (!eligible.length) throw new Error('No completed trusted exact-base main coverage run');
  return eligible[0];
}

// Only the accepted pre-replacement commit may bootstrap without the new job.
// No convenient older baseline, arbitrary missing gate or failed native run is
// accepted. A diagnostic provider failure alone does not invalidate coverage.
const BOOTSTRAP_SHA = 'd1ab2e5d0f5d79e29dc54dea89b8fa2a2ad61482';
export function requireNativeBaselineJobs(jobs, sha) {
  const required = ['Classify Rust changes', 'Rust core quality', 'Rust 1.99.1 verification',
    'Rust 1.99.1 workspace checks', 'Rust 1.99.1 WebAssembly check'];
  if (sha !== BOOTSTRAP_SHA) required.push('Rust project coverage');
  return required.map((name) => {
    const matching = jobs.filter((job) => job.name === name);
    if (matching.length !== 1 || matching[0].head_sha !== sha
        || matching[0].status !== 'completed' || matching[0].conclusion !== 'success') {
      throw new Error(`Trusted baseline native job did not pass: ${name}`);
    }
    return { name, conclusion: matching[0].conclusion, headSha: sha };
  });
}

export function selectBaselineArtifact(artifacts, run, sha) {
  const matching = artifacts.filter((artifact) => artifact.name === 'rust-coverage' && !artifact.expired);
  if (matching.length !== 1) throw new Error('Missing, expired or ambiguous baseline artifact');
  const artifact = matching[0];
  if (artifact.workflow_run?.id !== run.id || artifact.workflow_run?.head_sha !== sha
      || artifact.workflow_run?.head_branch !== 'main'
      || artifact.workflow_run?.repository_id !== run.repository.id
      || artifact.workflow_run?.head_repository_id !== run.repository.id
      || !/^sha256:[a-f0-9]{64}$/.test(artifact.digest ?? '')) {
    throw new Error('Baseline artifact provenance/digest mismatch');
  }
  return artifact;
}

function gh(path, binary = false) {
  return execFileSync('gh', ['api', path], { encoding: binary ? undefined : 'utf8', maxBuffer: MAX_BYTES });
}

// Recovery is limited to reviewed exact-main reports and immutable anchors.
// Every ordinary baseline still requires all six native/coverage/aggregate jobs.
const recoveryProfiles = [
  {
    base: {
      sha: '615b2e17cf97f39d1090b591061f193b2faf4cb3', runId: 41295426677, artifactId: 13079485453,
      archiveDigest: 'sha256:54862f05e2d647031e6c18c887e3c016b18d1e1251894704915d692c273e6dcf',
    },
    anchor: {
      sha: '22087510588589a8823743f7736aaf328318e1d8', runId: 41287167761, artifactId: 13075733686,
      archiveDigest: 'sha256:a1d6876274277f0338339366b0e004bd1b5434cb8949d373f0b5b7c140097ebc',
    },
  },
  {
    base: {
      sha: '03f038a48cac450a5ec9ee0723bc9360786d539a', runId: 43597595767, artifactId: 14115830979,
      archiveDigest: 'sha256:8a10134ea4ac0104cad8951e2f1211e4a4b2709d728e57473994945760bd9721',
    },
    anchor: {
      sha: 'ab9834d14e254c9a3138a6ddb75c57a33aa892c3', runId: 42369359619, artifactId: 13573493387,
      archiveDigest: 'sha256:94f50ad5e7ff04dc70285c86f3c010ed8e46d419a8ce720ba7c4677542e0bf19',
    },
  },
  {
    base: {
      sha: 'a17258a7e837cdfd5db493d7de024e8fa11bf66a', runId: 51979279360, artifactId: 17924233509,
      archiveDigest: 'sha256:97202b783e7916645b823ab40c29eea1f5fd1411b6eb6ab015a57ffcb70ed0c1',
    },
    anchor: {
      sha: 'da44c9b144c8138f056bfeb48ebdf0d8078280f1', runId: 51785267258, artifactId: 17851711072,
      archiveDigest: 'sha256:2cc7817dcebe8585f2ea6090773a74ada25e8625a63afb0e84fa5a88400fefc7',
    },
  },
];

// A separate qualification contract: the successful direct parent supplies
// trust, and the exact-base report must corroborate every source-line hit.
// The base's later dependency-policy failure remains a failure. This does not
// admit a failed producer through either historical recovery profile.
const sourceEquivalentProfile = {
  repository: 'edithatogo/kairos', repositoryId: 1229600990, treeEntries: 4123,
  base: {
    sha: 'a81f5a3a9e74ae178c296235103c81e314623693',
    tree: 'a6b54d46d3b6ba0e728f17a32536538e858e0594',
    runId: 50306682766, artifactId: 17232173773,
    archiveDigest: 'sha256:ec2114062cc3efd6dff179f35c304b9dc742a02dd26591cd1969023d514a9713',
    reportSha256: '9c967adccc76fdc80d5619ccc67b8cd83337d1a4df2ef0f4b76e8769c4c3f5c9',
    jobIds: [155174136499, 155174462433, 155174462334, 155174462385, 155185462760, 155185460004, 155185575295],
  },
  anchor: {
    sha: '5562bbfc2da9a0149c94de60ace847809ebc103a',
    parent: '631024c20a9b74463016ca0eca24cee459efabed',
    tree: '70c923841f22d9ac8af59e70e5bcecfca8e78a18',
    runId: 45902140108, artifactId: 15156459176,
    archiveDigest: 'sha256:32ab20053924c30bd01f199c1f6aa5059475353879f31c756a303fc0812572e8',
    reportSha256: '33630cad53909b73c3a657ef6cd05cebe7f188cdb6f459b55c37943ea0005753',
    jobIds: [140190214177, 140190261483, 140190261467, 140190261501, 140195671969, 140195801957, 140195829089],
  },
};

// Ancestor tree objects necessarily change with the one reviewed leaf. Every
// other path, mode, type and object identity must be identical, including files
// outside Rust directories that could be read by build scripts or test helpers.
const sourceEquivalentChanges = [
  ['templates', '040000', 'tree', 'b855d0ddb7cabbd13bd5d57482be2b18b4edaf3d', '68e45a9ddeced4435ebb343fb6ad85c9312fe836'],
  ['templates/bindings', '040000', 'tree', '659e0cb7315818dbb36f98ef7b5c3db15bdb5978', '200127fe50e69e1073b8ba249cdd97986b6435b1'],
  ['templates/bindings/typescript', '040000', 'tree', '9e75ea9042074a0a43414f4e090774dd377f0f1c', '6dd3bf3404665232599c64cd759ed142312ecef6'],
  ['templates/bindings/typescript/package.json', '100644', 'blob', '06bfe046bbeaefdde567607d2d257c964c07f9ae', '6b531b9daa1b7682b768f3b80591d6110da9fedf'],
];

export function requireEquivalentSource(baseCommit, baseTree, anchorCommit, anchorTree) {
  const profile = sourceEquivalentProfile;
  const maps = [[baseCommit, baseTree, profile.base, profile.anchor.sha],
    [anchorCommit, anchorTree, profile.anchor, profile.anchor.parent]].map(([commit, tree, pin, parent]) => {
    if (commit.sha !== pin.sha || commit.tree?.sha !== pin.tree || commit.parents?.length !== 1
        || commit.parents[0].sha !== parent || tree.sha !== pin.tree || tree.truncated !== false
        || !Array.isArray(tree.tree) || tree.tree.length !== profile.treeEntries) {
      throw new Error('Source-equivalence commit/complete-tree identity mismatch');
    }
    const entries = new Map();
    for (const entry of tree.tree) {
      if (typeof entry.path !== 'string' || entry.path.split('/').some(part => !part || part === '.' || part === '..')
          || entries.has(entry.path) || !/^[a-f0-9]{40}$/.test(entry.sha)
          || !['100644:blob', '100755:blob', '120000:blob', '040000:tree', '160000:commit'].includes(`${entry.mode}:${entry.type}`)) {
        throw new Error('Invalid source-equivalence tree entry');
      }
      entries.set(entry.path, entry);
    }
    return entries;
  });
  const [base, anchor] = maps;
  const changed = [];
  for (const [path, before] of anchor) {
    const after = base.get(path);
    if (!after || before.mode !== after.mode || before.type !== after.type) throw new Error('Source-equivalence path/mode/type mismatch');
    if (before.sha !== after.sha) {
      const pin = sourceEquivalentChanges.find(([name]) => name === path);
      if (!pin || before.mode !== pin[1] || before.type !== pin[2] || before.sha !== pin[3] || after.sha !== pin[4]) {
        throw new Error('Unreviewed source-equivalence change');
      }
      changed.push(path);
    }
  }
  if (changed.length !== sourceEquivalentChanges.length) throw new Error('Missing reviewed source-equivalence change');
  return { baseTree: profile.base.tree, anchorTree: profile.anchor.tree,
    entries: base.size, changedPaths: changed.sort(), excludedInput: sourceEquivalentChanges.at(-1)[0] };
}

const sourceEquivalentJobNames = ['Classify Rust changes', 'Rust 1.99.1 verification',
  'Rust 1.99.1 workspace checks', 'Rust 1.99.1 WebAssembly check',
  'Rust project coverage', 'Rust core quality', 'Codecov OIDC upload'];
const sourceEquivalentNativeSteps = [
  'Set up job', 'Run actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
  'Install current stable Rust 1.99.1', 'Run Swatinem/rust-cache@d1527c8f67ef9af357290475d4af4b0fab8f12e0',
  'Install pinned cargo tools', 'Install native MPI build prerequisites',
  'Prepare pinned HDF5 library and independent reader', 'Prepare pinned ADIOS2 library and independent reader',
  'Prepare pinned ONNX Runtime library', 'Verify workspace readiness', 'Format', 'Clippy',
  'Reclaim non-coverage build artifacts', 'Workspace tests and core coverage',
  'Capture runner resources after coverage', 'Native MPI API exchange on two and four ranks',
  'Preserve coverage report', 'Doctests', 'Docs', 'Dependency policy',
  'Post Run Swatinem/rust-cache@d1527c8f67ef9af357290475d4af4b0fab8f12e0',
  'Post Run actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1', 'Complete job',
];

export function requireSourceEquivalentJobs(baseRun, baseJobs, anchorRun, anchorJobs) {
  const profile = sourceEquivalentProfile;
  const observed = [[baseRun, baseJobs, profile.base, false], [anchorRun, anchorJobs, profile.anchor, true]]
    .map(([run, jobs, pin, anchor]) => {
      selectBaselineRun([run], profile.repository, pin.sha);
      if (run.id !== pin.runId || run.run_attempt !== 1 || run.conclusion !== (anchor ? 'success' : 'failure')
          || run.repository?.id !== profile.repositoryId || run.head_repository?.id !== profile.repositoryId
          || jobs.length !== sourceEquivalentJobNames.length) throw new Error('Source-equivalence run identity mismatch');
      if (anchor) requireNativeBaselineJobs(jobs, pin.sha);
      return sourceEquivalentJobNames.map((name, index) => {
        const matching = jobs.filter(job => job.name === name);
        const expected = anchor || [0, 2, 3].includes(index) ? 'success' : [1, 5].includes(index) ? 'failure' : 'skipped';
        const job = matching[0];
        if (matching.length !== 1 || job.id !== pin.jobIds[index] || job.run_id !== pin.runId || job.run_attempt !== 1
            || job.head_sha !== pin.sha || job.status !== 'completed' || job.conclusion !== expected) {
          throw new Error('Unexpected source-equivalence job: ' + name);
        }
        if (!anchor && index === 1) {
          if (job.steps?.length !== sourceEquivalentNativeSteps.length) throw new Error('Incomplete exact-base native step evidence');
          sourceEquivalentNativeSteps.forEach((stepName, position) => {
            const step = job.steps[position];
            const conclusion = position === 19 ? 'failure' : position === 20 ? 'skipped' : 'success';
            const number = position < 20 ? position + 1 : position + 19;
            if (step.name !== stepName || step.number !== number || step.status !== 'completed' || step.conclusion !== conclusion) {
              throw new Error('Unexpected exact-base native step: ' + stepName);
            }
          });
        }
        return { name, id: job.id, conclusion: job.conclusion, headSha: pin.sha };
      });
    });
  return { base: observed[0], anchor: observed[1] };
}

export function requireSourceEquivalentReports(base, anchor) {
  for (const [report, pin] of [[base, sourceEquivalentProfile.base], [anchor, sourceEquivalentProfile.anchor]]) {
    requirePinnedReport(report, pin);
    if (createHash('sha256').update(report.text).digest('hex') !== pin.reportSha256) throw new Error('Source-equivalent LCOV identity mismatch');
  }
  return requireIdenticalCoverage(anchor.text, base.text);
}

function requirePinnedReport(report, pin) {
  if (report.runId !== pin.runId || report.artifactId !== pin.artifactId || report.archiveDigest !== pin.archiveDigest) {
    throw new Error('Recovery coverage artifact identity mismatch');
  }
}

export function recoveryJobs(run, jobs, sha = recoveryProfiles[0].base.sha) {
  // These two downstream jobs failed on missing parent evidence. All report
  // producers must still have succeeded on the pinned protected-main attempt.
  const profile = recoveryProfiles.find(({ base }) => base.sha === sha);
  if (!profile || run.id !== profile.base.runId || run.run_attempt !== 1) throw new Error('Unexpected recovery run');
  return ['Classify Rust changes', 'Rust 1.99.1 verification', 'Rust 1.99.1 workspace checks',
    'Rust 1.99.1 WebAssembly check', 'Rust project coverage', 'Rust core quality'].map(name => {
    const matches = jobs.filter(job => job.name === name);
    const expected = ['Rust project coverage', 'Rust core quality'].includes(name) ? 'failure' : 'success';
    if (matches.length !== 1 || matches[0].head_sha !== profile.base.sha || matches[0].status !== 'completed'
        || matches[0].conclusion !== expected) throw new Error('Unexpected recovery job: ' + name);
    return { name, conclusion: expected, headSha: profile.base.sha };
  });
}

export function fetchBaseline(repository, sha) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository) || !/^[a-f0-9]{40}$/.test(sha)) throw new Error('Invalid repository/base SHA');
  // GitHub's status filter can hide a completed exact-base run.
  // selectBaselineRun checks the returned run's status and provenance.
  const data = JSON.parse(gh(`repos/${repository}/actions/workflows/ci-core.yml/runs?event=push&branch=main&head_sha=${sha}&per_page=100`));
  const run = selectBaselineRun(data.workflow_runs, repository, sha);
  const jobListing = JSON.parse(gh(`repos/${repository}/actions/runs/${run.id}/jobs?filter=latest&per_page=100`));
  const recovery = repository === 'edithatogo/kairos'
    ? recoveryProfiles.find(({ base }) => base.sha === sha) : undefined;
  let equivalent;
  if (repository === sourceEquivalentProfile.repository && sha === sourceEquivalentProfile.base.sha) {
    const anchor = fetchBaseline(repository, sourceEquivalentProfile.anchor.sha);
    const observed = requireSourceEquivalentJobs(run, jobListing.jobs, anchor.run, anchor.jobs);
    const commit = (pin) => JSON.parse(gh(`repos/${repository}/git/commits/${pin.sha}`));
    const tree = (pin) => JSON.parse(gh(`repos/${repository}/git/trees/${pin.tree}?recursive=1`));
    const source = requireEquivalentSource(commit(sourceEquivalentProfile.base), tree(sourceEquivalentProfile.base),
      commit(sourceEquivalentProfile.anchor), tree(sourceEquivalentProfile.anchor));
    equivalent = { anchor, observed, source };
  }
  const nativeJobs = equivalent ? equivalent.observed.base
    : recovery ? recoveryJobs(run, jobListing.jobs, sha) : requireNativeBaselineJobs(jobListing.jobs, sha);
  const listing = JSON.parse(gh(`repos/${repository}/actions/runs/${run.id}/artifacts?per_page=100`));
  const artifact = selectBaselineArtifact(listing.artifacts, run, sha);
  const archive = gh(`repos/${repository}/actions/artifacts/${artifact.id}/zip`, true);
  if (`sha256:${createHash('sha256').update(archive).digest('hex')}` !== artifact.digest) throw new Error('Baseline archive checksum mismatch');
  const directory = mkdtempSync(join(tmpdir(), 'kairos-coverage-'));
  try {
    const zip = join(directory, 'baseline.zip');
    writeFileSync(zip, archive);
    const entries = execFileSync('unzip', ['-Z1', zip], { encoding: 'utf8', maxBuffer: MAX_BYTES }).trim().split(/\r?\n/);
    if (entries.length !== 1 || entries[0] !== 'lcov.info') throw new Error('Unexpected baseline archive contents');
    const text = execFileSync('unzip', ['-p', zip, 'lcov.info'], { encoding: 'utf8', maxBuffer: MAX_BYTES });
    const report = { text, runId: run.id, artifactId: artifact.id, archiveDigest: artifact.digest, nativeJobs,
      run, jobs: jobListing.jobs };
    if (equivalent) {
      const equality = requireSourceEquivalentReports(report, equivalent.anchor);
      report.recovery = {
        kind: 'source-equivalent-successful-anchor',
        trustSource: {
          sha: sourceEquivalentProfile.anchor.sha, runId: equivalent.anchor.runId, runAttempt: 1,
          artifactId: equivalent.anchor.artifactId, archiveDigest: equivalent.anchor.archiveDigest,
          reportSha256: sourceEquivalentProfile.anchor.reportSha256, nativeJobs: equivalent.observed.anchor,
        },
        exactBaseObservation: {
          sha, runId: run.id, runAttempt: run.run_attempt, conclusion: run.conclusion,
          reportSha256: sourceEquivalentProfile.base.reportSha256,
          nativeSteps: jobListing.jobs.find(job => job.name === 'Rust 1.99.1 verification').steps
            .map(({ name, number, status, conclusion }) => ({ name, number, status, conclusion })),
        },
        source: equivalent.source, reportEquality: equality,
      };
    } else if (recovery) {
      requirePinnedReport(report, recovery.base);
      const anchor = fetchBaseline(repository, recovery.anchor.sha);
      requirePinnedReport(anchor, recovery.anchor);
      const comparison = compareCoverage(anchor.text, text);
      if (comparison.status !== 'pass') throw new Error('Exact base regressed against trusted recovery anchor');
      report.recovery = { anchor: recovery.anchor, ...comparison };
    }
    return report;
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function main() {
  const repository = process.env.GITHUB_REPOSITORY;
  const baseSha = process.env.COVERAGE_BASE_SHA;
  const candidateSha = process.env.GITHUB_SHA;
  if (!/^[a-f0-9]{40}$/.test(candidateSha ?? '') || baseSha === candidateSha) throw new Error('Invalid candidate/base pair');
  const baseline = fetchBaseline(repository, baseSha);
  const candidateText = readFileSync(process.argv[2] ?? 'lcov.info', 'utf8');
  const receipt = { schemaVersion: 1, repository, baseSha, candidateSha,
    baselineRunId: baseline.runId, baselineArtifactId: baseline.artifactId,
    baselineArchiveDigest: baseline.archiveDigest,
    baselineNativeJobs: baseline.nativeJobs, recovery: baseline.recovery,
    baseReportSha256: createHash('sha256').update(baseline.text).digest('hex'),
    candidateReportSha256: createHash('sha256').update(candidateText).digest('hex'),
    scope: 'complete workspace --all-features LCOV (rust-core upload flag)',
    ...compareCoverage(baseline.text, candidateText) };
  mkdirSync('artifacts/project-coverage', { recursive: true });
  writeFileSync('artifacts/project-coverage/receipt.json', `${JSON.stringify(receipt, null, 2)}\n`);
  const summary = `Workspace coverage: ${receipt.base.hit}/${receipt.base.found} → ${receipt.candidate.hit}/${receipt.candidate.found}; zero-regression gate: ${receipt.status}\n`;
  process.stdout.write(summary);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  if (receipt.status !== 'pass') process.exitCode = 1;
}

export function writeFailureReceipt(error) {
  try {
    mkdirSync('artifacts/project-coverage', { recursive: true });
    const receipt = {
      schemaVersion: 1,
      repository: process.env.GITHUB_REPOSITORY ?? null,
      baseSha: process.env.COVERAGE_BASE_SHA ?? null,
      candidateSha: process.env.GITHUB_SHA ?? null,
      status: 'fail',
      error: error instanceof Error ? error.message : String(error),
    };
    writeFileSync('artifacts/project-coverage/receipt.json', JSON.stringify(receipt, null, 2));
  } catch {
    // Best effort only: the original coverage error still fails the job.
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { main(); } catch (error) { writeFailureReceipt(error); console.error(error.message); process.exitCode = 1; }
}
