import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fetchReport, reportIdentity, verifyPublication } from '../../scripts/validation/verify-scorecard-publication.mjs';

const repository = 'edithatogo/kairos';
const sample = () => ({
  date: '2026-12-18T12:00:00Z',
  repo: { name: 'github.com/' + repository, commit: 'a'.repeat(40) },
  scorecard: { version: 'v5.6.0', commit: 'b'.repeat(40) },
  score: 6.8,
  checks: [{ name: 'Token-Permissions', score: 10 }, { name: 'Vulnerabilities', score: 0 }],
});
const options = (readReport) => ({
  repository, readReport, sleep: async () => {},
  now: () => '2026-12-18T12:00:30Z', attempts: 1, delayMs: 0,
});

test('accepts the emitted scan identity independently of the triggering checkout', async () => {
  const expected = sample();
  const published = structuredClone(expected);
  published.checks.reverse();
  const receipt = await verifyPublication(expected, options(async () => published));
  assert.equal(receipt.status, 'verified');
  assert.equal(receipt.expected.commit, 'a'.repeat(40));
  assert.equal(receipt.attempts.length, 1);
});

test('rejects an older report for the same commit', async () => {
  const stale = sample();
  stale.date = '2026-12-14T12:00:00Z';
  const receipt = await verifyPublication(sample(), options(async () => stale));
  assert.equal(receipt.status, 'mismatch');
});

test('reports a newer latest-only result as superseded without claiming publication', async () => {
  const newer = sample();
  newer.date = '2026-12-18T12:01:00Z';
  newer.repo.commit = 'c'.repeat(40);
  assert.equal((await verifyPublication(sample(), options(async () => newer))).status, 'superseded');
});

test('rejects another commit, changed tool, and changed check scores', async () => {
  for (const mutate of [
    (value) => { value.repo.commit = 'c'.repeat(40); },
    (value) => { value.scorecard.version = 'v0.0.0'; },
    (value) => { value.checks[1].score = 10; },
  ]) {
    const wrong = sample();
    mutate(wrong);
    assert.equal((await verifyPublication(sample(), options(async () => wrong))).status, 'mismatch');
  }
});

test('bounds read-only propagation polling and retains the first failure', async () => {
  let calls = 0;
  const delays = [];
  const receipt = await verifyPublication(sample(), {
    ...options(async () => {
      calls += 1;
      if (calls === 1) throw new Error('HTTP 503');
      return sample();
    }),
    attempts: 3, delayMs: 12, sleep: async (delay) => delays.push(delay),
  });
  assert.equal(receipt.status, 'verified');
  assert.equal(calls, 2);
  assert.deepEqual(delays, [12]);
  assert.equal(receipt.attempts[0].error, 'HTTP 503');
});

test('unavailable API exhausts the bounded attempts without a pass', async () => {
  let calls = 0;
  const receipt = await verifyPublication(sample(), {
    ...options(async () => { calls += 1; throw new Error('API unavailable'); }), attempts: 3,
  });
  assert.equal(receipt.status, 'unavailable');
  assert.equal(calls, 3);
  assert.equal(receipt.attempts.length, 3);
});

test('rejects malformed and foreign reports before declaring success', async () => {
  for (const mutate of [
    (value) => { value.repo.name = 'github.com/someone/else'; },
    (value) => { value.repo.commit = 'invalid'; },
    (value) => { value.date = 'invalid'; },
    (value) => { value.checks = []; },
    (value) => { value.checks.push(value.checks[0]); },
    (value) => { value.checks[0].score = 11; },
  ]) {
    const invalid = sample();
    mutate(invalid);
    assert.throws(() => reportIdentity(invalid, repository));
    assert.equal((await verifyPublication(sample(), options(async () => invalid))).status, 'unavailable');
  }
});

test('invalid expected report performs no API request', async () => {
  let called = false;
  await assert.rejects(() => verifyPublication({}, options(async () => { called = true; return sample(); })));
  assert.equal(called, false);
});

test('polling cannot be configured as unbounded', async () => {
  await assert.rejects(() => verifyPublication(sample(), { ...options(async () => sample()), attempts: 6 }));
});

test('transport performs a public GET, rejects redirects and propagates HTTP errors', async () => {
  const result = await fetchReport('https://api.scorecard.dev/example', async (_url, request) => {
    assert.equal(request.method, 'GET');
    assert.equal(request.redirect, 'error');
    assert.deepEqual(request.headers, { Accept: 'application/json' });
    assert.ok(request.signal);
    return { ok: true, json: async () => sample() };
  });
  assert.deepEqual(result, sample());
  await assert.rejects(() => fetchReport('https://api.scorecard.dev/example', async () => ({ ok: false, status: 503 })), /HTTP 503/);
});

test('workflow preserves alert gating when publication verification fails', () => {
  const workflow = readFileSync(new URL('../../.github/workflows/scorecard.yml', import.meta.url), 'utf8');
  const analysis = workflow.split('\n  publication:\n')[0];
  assert.ok(analysis.includes('results.json'));
  assert.ok(analysis.includes('wait-for-processing: true'));
  assert.ok(!analysis.includes('code-scanning-gate@'));
  const publication = workflow.split('\n  publication:\n')[1];
  assert.ok(publication);
  assert.match(publication, /needs: analysis/);
  assert.match(publication, /security-events: read/);
  assert.ok(!publication.includes('id-token:'));
  assert.match(publication, /- name: Gate high and critical code-scanning alerts\n        if: always\(\)/);
  assert.ok(publication.includes('commit-sha: ${{ github.sha }}'));
});
