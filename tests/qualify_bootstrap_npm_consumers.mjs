#!/usr/bin/env node
// Isolated, benign npm/native consumer qualification. No package publication.
// Registry audit acceptance is deliberately left to the existing strict gate.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync,
  rmSync, writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { delimiter, dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const [rootArgument, outputArgument] = process.argv.slice(2);
assert(rootArgument && outputArgument && process.argv.length === 4,
  'usage: node qualify_bootstrap_npm_consumers.mjs CHECKOUT_ROOT NEW_OUTPUT_DIR');
const root = realpathSync(rootArgument);
const output = resolve(outputArgument);
assert(!existsSync(output), 'qualification output must be a fresh directory');
mkdirSync(output, { recursive: true });
const logs = join(output, 'logs');
const work = mkdtempSync(join(tmpdir(), 'kairos-npm-consumers-'));
mkdirSync(logs);

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const fileDigest = path => digest(readFileSync(path));
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const writeJson = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
const tools = join(root, 'scripts/bootstrap-node-tools');
const npmManifest = join(tools, 'node_modules/npm/package.json');
const npmCli = join(tools, 'node_modules/npm/bin/npm-cli.js');
const requireNpm = createRequire(npmManifest);
const gypManifest = requireNpm.resolve('node-gyp/package.json');
const gypCli = requireNpm.resolve('node-gyp/bin/node-gyp.js');
const lock = json(join(tools, 'package-lock.json'));
const candidateLock = fileDigest(join(tools, 'package-lock.json'));
const expectedNpmVersion = lock.packages['node_modules/npm'].version;
const expectedGypVersion = lock.packages['node_modules/node-gyp'].version;
const expectedTarVersion = lock.packages['node_modules/tar'].version;
const receipt = {
  schema_version: 1,
  started_at: new Date().toISOString(),
  status: 'failed',
  scope: 'Benign native node-gyp and npm install/ci/pack/diff consumer qualification only',
  security_acceptance: 'Not determined here; preserve the separate actual strict registry audit result',
  checkout_root: root,
  runner_source_sha256: fileDigest(new URL(import.meta.url)),
  bootstrap_lock_sha256: candidateLock,
  commands: [],
  assertions: [],
};
let sequence = 0;
const emptyConfig = join(work, 'empty.npmrc');
const emptyGlobalConfig = join(work, 'empty-global.npmrc');
writeFileSync(emptyConfig, '');
writeFileSync(emptyGlobalConfig, '');
const childEnv = { ...process.env };
for (const key of Object.keys(childEnv)) {
  if (/^npm_config_/i.test(key)) delete childEnv[key];
}
childEnv.PATH = `${dirname(process.execPath)}${delimiter}${childEnv.PATH || ''}`;
childEnv.npm_config_userconfig = emptyConfig;
childEnv.npm_config_globalconfig = emptyGlobalConfig;
childEnv.npm_config_cache = join(work, 'npm-cache');
childEnv.KAIROS_EXPECTED_NODE_GYP = realpathSync(gypCli);
childEnv.KAIROS_EXPECTED_NODE_GYP_VERSION = expectedGypVersion;

function command(label, argv, cwd = work, timeout = 180000) {
  const stem = `${String(++sequence).padStart(2, '0')}-${label}`;
  const started = new Date().toISOString();
  const result = spawnSync(argv[0], argv.slice(1), {
    cwd, env: childEnv, encoding: 'utf8', timeout, maxBuffer: 8 * 1024 * 1024,
  });
  const stdout = result.stdout || '';
  const stderr = result.stderr || '';
  writeFileSync(join(logs, `${stem}.stdout`), stdout);
  writeFileSync(join(logs, `${stem}.stderr`), stderr);
  receipt.commands.push({
    label, argv, cwd, started_at: started, finished_at: new Date().toISOString(),
    exit_code: result.status, signal: result.signal,
    error: result.error ? String(result.error) : null,
    stdout: `logs/${stem}.stdout`, stdout_sha256: digest(stdout),
    stderr: `logs/${stem}.stderr`, stderr_sha256: digest(stderr),
  });
  assert.equal(result.error, undefined, `${label}: process execution failed`);
  assert.equal(result.signal, null, `${label}: process was signalled`);
  assert.equal(result.status, 0, `${label}: exit ${result.status}; see ${stem}.stderr`);
  return { stdout, stderr };
}

const npm = (label, args, cwd, timeout) => command(label,
  [process.execPath, npmCli, ...args, '--update-notifier=false'], cwd, timeout);

function packedArtifact(stdout, version) {
  const records = JSON.parse(stdout);
  const name = '@kairos/issue57-node-gyp-fixture';
  assert.deepEqual(Object.keys(records), [name], 'npm 12 pack emits one name-keyed record');
  const record = records[name];
  assert.equal(record.name, name);
  assert.equal(record.version, version);
  assert.equal(record.filename, `kairos-issue57-node-gyp-fixture-${version}.tgz`);
  return record;
}

const addonSource = `#include <node_api.h>

static napi_value add(napi_env env, napi_callback_info info) {
  size_t argc = 2;
  napi_value args[2], result;
  int32_t left, right;
  if (napi_get_cb_info(env, info, &argc, args, NULL, NULL) != napi_ok || argc != 2 ||
      napi_get_value_int32(env, args[0], &left) != napi_ok ||
      napi_get_value_int32(env, args[1], &right) != napi_ok) {
    napi_throw_type_error(env, NULL, "two integer arguments required");
    return NULL;
  }
  if (napi_create_int32(env, left + right, &result) != napi_ok) return NULL;
  return result;
}

static napi_value init(napi_env env, napi_value exports) {
  napi_property_descriptor property = { "add", NULL, add, NULL, NULL, NULL, napi_default, NULL };
  if (napi_define_properties(env, exports, 1, &property) != napi_ok) return NULL;
  return exports;
}

NAPI_MODULE(NODE_GYP_MODULE_NAME, init)
`;

const testSource = `const assert = require('node:assert/strict');
const addon = require('./build/Release/qualification.node');
assert.equal(addon.add(19, 23), 42);
assert.equal(addon.add(-12, 5), -7);
assert.equal(addon.add(0, 0), 0);
console.log(JSON.stringify({ results: [42, -7, 0], node: process.version }));
`;

const postinstallSource = `const assert = require('node:assert/strict');
const { readFileSync, realpathSync, writeFileSync } = require('node:fs');
const { dirname, join } = require('node:path');
const observed = realpathSync(process.env.npm_config_node_gyp);
assert.equal(observed, process.env.KAIROS_EXPECTED_NODE_GYP,
  'npm lifecycle did not use the qualified external node-gyp');
const manifest = JSON.parse(readFileSync(join(dirname(observed), '..', 'package.json'), 'utf8'));
assert.equal(manifest.version, process.env.KAIROS_EXPECTED_NODE_GYP_VERSION);
require('./test.cjs');
writeFileSync('lifecycle-receipt.json', JSON.stringify({
  node_gyp_path: observed, node_gyp_version: manifest.version,
  node_version: process.version, default_install_command: 'node-gyp rebuild',
  postinstall_native_assertions: 'passed'
}, null, 2) + '\\n');
`;

function fixture(directory, version, marker) {
  mkdirSync(directory);
  writeJson(join(directory, 'package.json'), {
    name: '@kairos/issue57-node-gyp-fixture', version, private: true, license: 'MIT',
    description: 'Disposable benign native qualification fixture; never published',
    main: 'build/Release/qualification.node',
    files: ['addon.c', 'binding.gyp', 'test.cjs', 'postinstall.cjs', 'marker.txt'],
    gypfile: true,
    config: { node_gyp_devdir: join(work, 'headers') },
    scripts: { postinstall: 'node postinstall.cjs', test: 'node test.cjs' },
  });
  writeJson(join(directory, 'binding.gyp'), {
    targets: [{ target_name: 'qualification', sources: ['addon.c'], defines: ['NAPI_VERSION=8'] }],
  });
  writeFileSync(join(directory, 'addon.c'), addonSource);
  writeFileSync(join(directory, 'test.cjs'), testSource);
  writeFileSync(join(directory, 'postinstall.cjs'), postinstallSource);
  writeFileSync(join(directory, 'marker.txt'), `${marker}\n`);
}

try {
  assert.equal(process.version, 'v26.13.1', 'qualification requires the selected Node 26.13.1');
  const python = join(root, '.venv/bin/python');
  assert(existsSync(python), 'qualification requires the selected repository Python environment');
  childEnv.PYTHON = python;
  command('python-runtime', [python, join(root, 'scripts/python_runtime.py')], root);
  receipt.python_profile = { executable: python, expected_version: '3.15.2' };
  assert.equal(fileDigest(join(tools, 'package-lock.json')), candidateLock);
  command('installed-bootstrap-identity-before', [process.execPath, join(tools, 'validate_npm_cli.mjs')], root);
  assert.equal(json(npmManifest).version, expectedNpmVersion);
  assert.equal(json(gypManifest).version, expectedGypVersion);
  assert.equal(realpathSync(gypManifest), realpathSync(join(tools, 'node_modules/node-gyp/package.json')));
  const tarManifest = createRequire(gypManifest).resolve('tar/package.json');
  assert.match(expectedTarVersion, /^8\./);
  assert.equal(json(tarManifest).version, expectedTarVersion);
  receipt.identities = {
    node_version: process.version, node_binary_sha256: fileDigest(process.execPath),
    npm_version: json(npmManifest).version, npm_cli_sha256: fileDigest(npmCli),
    node_gyp_version: json(gypManifest).version, node_gyp_path: realpathSync(gypCli),
    node_gyp_cli_sha256: fileDigest(gypCli), tar_version: json(tarManifest).version,
    candidate_lock_sha256: fileDigest(join(tools, 'package-lock.json')),
  };
  command('node-gyp-version', [process.execPath, gypCli, '--version']);
  const first = join(work, 'fixture-1');
  const second = join(work, 'fixture-2');
  fixture(first, '1.0.0', 'qualified-original');
  fixture(second, '1.0.1', 'qualified-updated');
  receipt.fixture_source_sha256 = Object.fromEntries(
    ['package.json', 'binding.gyp', 'addon.c', 'test.cjs', 'postinstall.cjs', 'marker.txt']
      .map(name => [name, fileDigest(join(first, name))]),
  );
  const native = command('direct-native-rebuild',
    [process.execPath, gypCli, 'rebuild', `--devdir=${join(work, 'headers')}`], first, 240000);
  assert((native.stdout + native.stderr).includes(`using node-gyp@${expectedGypVersion}`));
  command('direct-native-load', [process.execPath, join(first, 'test.cjs')], first);
  receipt.direct_native_binary_sha256 = fileDigest(join(first, 'build/Release/qualification.node'));
  // npm-packlist includes an existing package main even outside the files list.
  // Remove the direct-build output so the packed consumer must compile its own.
  rmSync(join(first, 'build'), { recursive: true });
  const archiveDirectory = join(work, 'archives');
  mkdirSync(archiveDirectory);
  const firstPack = packedArtifact(npm('pack-v1',
    ['pack', '--ignore-scripts', '--json', '--pack-destination', archiveDirectory], first).stdout, '1.0.0');
  const secondPack = packedArtifact(npm('pack-v2',
    ['pack', '--ignore-scripts', '--json', '--pack-destination', archiveDirectory], second).stdout, '1.0.1');
  const firstArchive = join(archiveDirectory, firstPack.filename);
  const secondArchive = join(archiveDirectory, secondPack.filename);
  for (const record of [firstPack, secondPack]) {
    assert(record.files.some(file => file.path === 'addon.c'));
    assert(record.files.some(file => file.path === 'binding.gyp'));
    assert(!record.files.some(file => file.path.startsWith('build/')),
      'packed fixture must require a fresh native build');
  }
  receipt.packages = [firstArchive, secondArchive].map(path => ({
    path, sha256: fileDigest(path),
  }));
  copyFileSync(firstArchive, join(output, firstPack.filename));
  copyFileSync(secondArchive, join(output, secondPack.filename));
  const diff = npm('diff-two-local-tarballs',
    ['diff', `--diff=file:${firstArchive}`, `--diff=file:${secondArchive}`, '--diff-text'], work);
  assert.match(diff.stdout, /-qualified-original/);
  assert.match(diff.stdout, /\+qualified-updated/);
  assert.match(diff.stdout, /marker\.txt/);
  const consumer = join(work, 'consumer');
  mkdirSync(consumer);
  writeJson(join(consumer, 'package.json'), {
    name: 'kairos-issue57-disposable-consumer', version: '1.0.0', private: true,
    dependencies: { '@kairos/issue57-node-gyp-fixture': `file:${firstArchive}` },
    // npm 12 requires an explicit approval for even a local known-source addon.
    // Scope it to this exact fixture archive; no global or wildcard permission.
    allowScripts: { [`file:${firstArchive}`]: true },
  });
  receipt.fixture_lifecycle_approval = { source: `file:${firstArchive}`, sha256: fileDigest(firstArchive) };
  const install = npm('install-local-native-tarball',
    ['install', '--no-audit', '--no-fund', '--ignore-scripts=false', '--foreground-scripts'], consumer, 240000);
  assert((install.stdout + install.stderr).includes(`using node-gyp@${expectedGypVersion}`));
  const installed = join(consumer, 'node_modules/@kairos/issue57-node-gyp-fixture');
  assert.equal(readFileSync(join(installed, 'marker.txt'), 'utf8'), 'qualified-original\n');
  copyFileSync(join(installed, 'lifecycle-receipt.json'), join(output, 'install-lifecycle-receipt.json'));
  command('installed-native-load', [process.execPath, join(installed, 'test.cjs')], consumer);
  const fixtureLockBefore = fileDigest(join(consumer, 'package-lock.json'));
  copyFileSync(join(consumer, 'package-lock.json'), join(output, 'consumer-package-lock.json'));
  rmSync(join(consumer, 'node_modules'), { recursive: true });
  assert(!existsSync(installed));
  const ci = npm('clean-ci-local-native-tarball',
    ['ci', '--no-audit', '--no-fund', '--ignore-scripts=false', '--foreground-scripts'], consumer, 240000);
  assert((ci.stdout + ci.stderr).includes(`using node-gyp@${expectedGypVersion}`));
  assert.equal(fileDigest(join(consumer, 'package-lock.json')), fixtureLockBefore);
  copyFileSync(join(installed, 'lifecycle-receipt.json'), join(output, 'ci-lifecycle-receipt.json'));
  command('ci-native-load', [process.execPath, join(installed, 'test.cjs')], consumer);
  assert.equal(fileDigest(join(tools, 'package-lock.json')), candidateLock,
    'consumer qualification must not alter the bootstrap lock');
  command('pacote-source-consumers', [process.execPath,
    join(dirname(fileURLToPath(import.meta.url)), 'qualify_bootstrap_pacote_consumers.mjs'),
    root, join(output, 'pacote')], root);
  command('installed-bootstrap-identity-after', [process.execPath, join(tools, 'validate_npm_cli.mjs')], root);
  receipt.assertions = [
    'Exact candidate lock and selected npm/node-gyp/tar identities verified',
    'Direct selected node-gyp build and native module load passed',
    'Both local npm packs contain source and omit prebuilt native outputs',
    'npm diff reads two packed archives and reports the expected content change',
    'npm install unpacked the local archive and its default lifecycle used the locked external node-gyp',
    'npm ci recreated node_modules, rebuilt and loaded the addon with an unchanged fixture lock',
    'The bootstrap candidate lock is byte-identical after consumer operations',
    'Pacote directory/file/stream/HTTP/offline-cache/Git and npm staged download contracts passed',
    'The installed bootstrap validator passed before and after consumer operations',
  ];
  receipt.status = 'passed';
} catch (error) {
  receipt.error = String(error?.stack || error);
  process.exitCode = 1;
} finally {
  receipt.finished_at = new Date().toISOString();
  writeJson(join(output, 'consumer-qualification.json'), receipt);
  console.log(JSON.stringify({ status: receipt.status, receipt: join(output, 'consumer-qualification.json') }));
  rmSync(work, { recursive: true, force: true });
}
