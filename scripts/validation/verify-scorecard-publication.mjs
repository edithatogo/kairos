#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

const REPOSITORY = /^[A-Za-z0-9][A-Za-z0-9-]*\/[A-Za-z0-9._-]+$/;
const SHA = /^[0-9a-f]{40}$/;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function reportIdentity(report, repository) {
  if (!REPOSITORY.test(repository ?? '')) throw new Error('Invalid expected repository');
  if (report?.repo?.name !== 'github.com/' + repository || !SHA.test(report?.repo?.commit ?? '')) {
    throw new Error('Report repository or commit is invalid');
  }
  if (typeof report.date !== 'string' || !Number.isFinite(Date.parse(report.date))) {
    throw new Error('Report date is invalid');
  }
  if (typeof report.scorecard?.version !== 'string' || !report.scorecard.version
      || !SHA.test(report.scorecard?.commit ?? '')) {
    throw new Error('Report tool identity is invalid');
  }
  if (typeof report.score !== 'number' || !Number.isFinite(report.score)
      || report.score < 0 || report.score > 10 || !Array.isArray(report.checks) || !report.checks.length) {
    throw new Error('Report score or checks are invalid');
  }
  const names = new Set();
  const checks = report.checks.map((check) => {
    if (typeof check?.name !== 'string' || !check.name || names.has(check.name)
        || !Number.isInteger(check.score) || check.score < -1 || check.score > 10) {
      throw new Error('Report check identity or score is invalid');
    }
    names.add(check.name);
    return { name: check.name, score: check.score };
  }).sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  return {
    repository: report.repo.name, commit: report.repo.commit,
    date: new Date(report.date).toISOString(),
    tool: { version: report.scorecard.version, commit: report.scorecard.commit },
    score: report.score, checks,
  };
}

export async function fetchReport(url, fetchImpl = globalThis.fetch) {
  const response = await fetchImpl(url, {
    method: 'GET', redirect: 'error',
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('Scorecard API returned HTTP ' + response.status);
  return response.json();
}

export async function verifyPublication(expectedReport, {
  repository, readReport = fetchReport, sleep = pause, now = () => new Date().toISOString(),
  attempts = 5, delayMs = 15000,
} = {}) {
  if (!Number.isInteger(attempts) || attempts < 1 || attempts > 5
      || !Number.isInteger(delayMs) || delayMs < 0 || delayMs > 15000) {
    throw new Error('Polling must remain within five attempts and 15-second intervals');
  }
  const expected = reportIdentity(expectedReport, repository);
  const url = 'https://api.scorecard.dev/projects/github.com/' + repository;
  const receipt = {
    schema_version: 1, status: 'unavailable', source: url,
    expected, expected_report: expectedReport, attempts: [],
  };
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const report = await readReport(url);
      const observed = reportIdentity(report, repository);
      receipt.observed = observed;
      receipt.observed_report = report;
      if (JSON.stringify(observed) === JSON.stringify(expected)) {
        receipt.status = 'verified';
      } else {
        receipt.status = Date.parse(observed.date) > Date.parse(expected.date)
          ? 'superseded' : 'mismatch';
      }
      receipt.attempts.push({ attempt, checked_at: now(), status: receipt.status, observed });
      if (receipt.status === 'verified') return receipt;
    } catch (error) {
      receipt.status = 'unavailable';
      receipt.attempts.push({
        attempt, checked_at: now(), status: 'unavailable',
        error: error instanceof Error ? error.message : String(error),
      });
    }
    if (attempt < attempts) await sleep(delayMs);
  }
  return receipt;
}

async function main() {
  const expectedPath = process.env.SCORECARD_RESULTS_PATH || 'artifacts/scorecard-analysis/results.json';
  const outputPath = process.env.SCORECARD_RECEIPT_PATH || 'artifacts/scorecard-publication.json';
  let receipt;
  try {
    const expected = JSON.parse(readFileSync(expectedPath, 'utf8'));
    receipt = await verifyPublication(expected, { repository: process.env.GITHUB_REPOSITORY });
  } catch (error) {
    receipt = {
      schema_version: 1, status: 'invalid_expected', attempts: [],
      error: error instanceof Error ? error.message : String(error),
    };
  }
  // upload-sarif attributes its results to the checkout, which can differ from
  // Scorecard's scan of default-branch HEAD. Preserve both identities.
  receipt.sarif_commit = process.env.GITHUB_SHA || null;
  receipt.workflow_run_id = process.env.GITHUB_RUN_ID || null;
  receipt.workflow_run_attempt = process.env.GITHUB_RUN_ATTEMPT || null;
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, JSON.stringify(receipt, null, 2) + '\n');
  console.log(JSON.stringify({
    status: receipt.status, attempts: receipt.attempts.length,
    scanned_commit: receipt.expected?.commit || null,
    sarif_commit: receipt.sarif_commit, receipt: outputPath,
  }));
  if (receipt.status !== 'verified') process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
