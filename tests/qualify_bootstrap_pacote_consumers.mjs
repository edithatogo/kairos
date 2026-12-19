#!/usr/bin/env node
// Ordinary local package sources only: directory, file, loopback HTTP and Git.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFile, execFileSync, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';

const [rootArg, outputArg] = process.argv.slice(2);
assert(rootArg && outputArg && process.argv.length === 4,
  'usage: node qualify_bootstrap_pacote_consumers.mjs CHECKOUT_ROOT NEW_OUTPUT_DIRECTORY');
const root = realpathSync(rootArg);
const output = resolve(outputArg);
mkdirSync(output);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hashFile = file => sha(readFileSync(file));
const readJson = file => JSON.parse(readFileSync(file, 'utf8'));
const saveJson = (name, value) => writeFileSync(join(output, name), JSON.stringify(value, null, 2) + '\n');
const tools = join(root, 'scripts/bootstrap-node-tools');
const lockPath = join(tools, 'package-lock.json');
const lock = readJson(lockPath);
const versions = { npm: 'node_modules/npm', pacote: 'node_modules/npm/node_modules/pacote',
  libnpmdiff: 'node_modules/npm/node_modules/libnpmdiff', 'node-gyp': 'node_modules/node-gyp' };
const tarVersion = lock.packages['node_modules/tar'].version;
assert.match(tarVersion, /^8\./);
const profile = {
  lock_sha256: hashFile(lockPath),
  consumers: Object.fromEntries(Object.entries(versions).map(([name, path]) =>
    [name, { version: lock.packages[path].version, tar_version: tarVersion }])),
  installed_sources: [
    'npm/node_modules/pacote/lib/dir.js', 'npm/node_modules/pacote/lib/fetcher.js',
    'npm/node_modules/pacote/lib/file.js', 'npm/node_modules/pacote/lib/remote.js',
    'npm/node_modules/pacote/lib/util/protected.js', 'npm/node_modules/pacote/lib/util/tar-create-options.js',
    'npm/lib/utils/tar.js', 'npm/lib/commands/stage/download.js',
    'npm/node_modules/libnpmdiff/lib/tarball.js', 'npm/node_modules/libnpmdiff/lib/untar.js',
  ],
};
const receipt = {
  schema_version: 1, status: 'failed', started_at: new Date().toISOString(),
  scope: 'Benign pacote source and streaming compatibility; no vulnerability reproduction or publication',
  root, profile, runner_sha256: hashFile(new URL(import.meta.url)),
  operations: [],
};
const work = mkdtempSync(join(tmpdir(), 'kairos-pacote-consumers-'));
const cache = join(work, 'cache');
let server;
let requests = 0;

async function operation(label, fn) {
  const row = { label, status: 'failed', started_at: new Date().toISOString() };
  receipt.operations.push(row);
  try {
    const result = await fn();
    row.status = 'passed';
    return result;
  } catch (error) {
    row.error = String(error?.stack || error);
    throw error;
  } finally {
    row.finished_at = new Date().toISOString();
  }
}

const expected = {
  'index.cjs': "module.exports = { marker: 'pacote-source-contract', count: 3 };\n",
  'data/unicode.txt': 'ordinary text — café — 日本語\n',
  'data/empty.txt': '',
  'bin/example.js': "#!/usr/bin/env node\nconsole.log('pacote-source-contract');\n",
};

function verifyExtracted(directory) {
  const manifest = readJson(join(directory, 'package.json'));
  assert.equal(manifest.name, '@kairos/issue57-pacote-source-fixture');
  assert.equal(manifest.version, '1.0.0');
  for (const [name, text] of Object.entries(expected)) {
    assert.equal(readFileSync(join(directory, name), 'utf8'), text, name);
  }
  assert.equal(statSync(join(directory, 'bin/example.js')).mode & 0o111, 0o111);
  assert.equal(statSync(join(directory, 'data/unicode.txt')).mode & 0o111, 0);
  return Object.fromEntries(Object.keys(expected).map(name => [name, hashFile(join(directory, name))]));
}

try {
  assert.equal(process.version, 'v26.13.1');
  const identityOutput = execFileSync(process.execPath, [join(tools, 'validate_npm_cli.mjs')],
    { cwd: root, encoding: 'utf8', timeout: 30000 });
  receipt.initial_identity_validation_sha256 = sha(identityOutput);
  const lock = join(tools, 'package-lock.json');
  assert.equal(hashFile(lock), profile.lock_sha256);
  const npmManifest = join(tools, 'node_modules/npm/package.json');
  const fromNpm = createRequire(npmManifest);
  const pacoteManifest = fromNpm.resolve('pacote/package.json');
  const pacote = fromNpm('pacote');
  const opts = {
    cache, Arborist: fromNpm('@npmcli/arborist'), ignoreScripts: true,
    fetchRetries: 0, fetchTimeout: 10000, timeout: 10000,
    registry: 'https://registry.npmjs.org/',
  };
  const observations = {};
  for (const name of ['npm', 'pacote', 'libnpmdiff', 'node-gyp']) {
    const manifest = name === 'npm' ? npmManifest : fromNpm.resolve(`${name}/package.json`);
    const tarManifest = createRequire(manifest).resolve('tar/package.json');
    observations[name] = {
      version: readJson(manifest).version,
      manifest_sha256: hashFile(manifest),
      tar_version: readJson(tarManifest).version,
      tar_manifest_sha256: hashFile(tarManifest),
    };
    assert.equal(observations[name].version, profile.consumers[name].version);
    assert.equal(observations[name].tar_version, profile.consumers[name].tar_version);
  }
  receipt.identities = observations;
  const sourceHashes = {};
  for (const relative of profile.installed_sources) {
    sourceHashes[relative] = hashFile(join(tools, 'node_modules', relative));
  }
  receipt.installed_source_sha256 = sourceHashes;
  const directory = join(work, 'package');
  mkdirSync(directory);
  mkdirSync(join(directory, 'data'));
  mkdirSync(join(directory, 'bin'));
  writeFileSync(join(directory, 'package.json'), JSON.stringify({
    name: '@kairos/issue57-pacote-source-fixture', version: '1.0.0', private: true,
    main: 'index.cjs', bin: { 'source-fixture': 'bin/example.js' },
    files: ['index.cjs', 'data', 'bin'], license: 'MIT',
  }, null, 2) + '\n');
  for (const [name, text] of Object.entries(expected)) {
    writeFileSync(join(directory, name), text, { mode: name.startsWith('bin/') ? 0o755 : 0o644 });
  }
  const source = `file:${directory}`;
  await operation('directory-manifest', async () => {
    const manifest = await pacote.manifest(source, opts);
    assert.equal(manifest.name, '@kairos/issue57-pacote-source-fixture');
    assert.equal(manifest.version, '1.0.0');
  });
  const packed = await operation('directory-tarball-buffer', () => pacote.tarball(source, opts));
  assert(Buffer.isBuffer(packed));
  const archive = join(output, 'benign-source-fixture.tgz');
  writeFileSync(archive, packed);
  const integrity = `sha512-${createHash('sha512').update(packed).digest('base64')}`;
  receipt.archive = { sha256: sha(packed), integrity, bytes: packed.length };
  const fileSpec = `file:${archive}`;
  const extracts = {};
  await operation('file-extract', async () => {
    const destination = join(work, 'file-extract');
    await pacote.extract(fileSpec, destination, { ...opts, integrity });
    extracts.file = verifyExtracted(destination);
  });
  await operation('file-tarball-stream-eof', () => pacote.tarball.stream(fileSpec, async stream => {
    const chunks = [];
    for await (const chunk of stream) chunks.push(Buffer.from(chunk));
    assert.equal(sha(Buffer.concat(chunks)), sha(packed));
  }, { ...opts, integrity }));
  await operation('file-tarball-write', async () => {
    const destination = join(output, 'file-copy.tgz');
    await pacote.tarball.file(fileSpec, destination, { ...opts, integrity });
    assert.equal(hashFile(destination), sha(packed));
  });
  server = createServer((request, response) => {
    requests += 1;
    if (!['/fixture.tgz', '/-/stage/123e4567-e89b-42d3-a456-426614174000/tarball'].includes(request.url)) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, {
      'Content-Type': 'application/octet-stream', 'Content-Length': packed.length,
      'Cache-Control': 'public, max-age=3600', ETag: '"issue57-benign-fixture-v1"',
    });
    response.end(packed);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}/fixture.tgz`;
  await operation('loopback-http-extract', async () => {
    const destination = join(work, 'http-extract');
    await pacote.extract(url, destination, { ...opts, integrity, preferOnline: true });
    extracts.http = verifyExtracted(destination);
    assert(requests > 0, 'HTTP fixture must actually have been requested');
  });
  await operation('npm-stage-download-from-loopback-registry', async () => {
    const stage = join(work, 'stage-download');
    mkdirSync(stage);
    const userConfig = join(stage, 'empty-user.npmrc');
    const globalConfig = join(stage, 'empty-global.npmrc');
    writeFileSync(userConfig, '');
    writeFileSync(globalConfig, '');
    const env = { ...process.env };
    for (const key of Object.keys(env)) if (/^npm_config_/i.test(key)) delete env[key];
    const stageId = '123e4567-e89b-42d3-a456-426614174000';
    const cli = join(tools, 'node_modules/npm/bin/npm-cli.js');
    const argv = [cli, 'stage', 'download', stageId, '--json',
      `--registry=http://127.0.0.1:${server.address().port}/`,
      `--cache=${join(work, 'npm-cache')}`,
      `--userconfig=${userConfig}`, `--globalconfig=${globalConfig}`, '--update-notifier=false'];
    let result;
    try {
      result = await promisify(execFile)(process.execPath, argv,
        { cwd: stage, env, encoding: 'utf8', timeout: 20000, maxBuffer: 1024 * 1024 });
    } catch (error) {
      writeFileSync(join(output, 'stage-download.stdout'), error.stdout || '');
      writeFileSync(join(output, 'stage-download.stderr'), error.stderr || '');
      receipt.stage_download = { argv, cwd: stage, exit_code: error.code,
        signal: error.signal || null, error: String(error) };
      throw error;
    }
    writeFileSync(join(output, 'stage-download.stdout'), result.stdout);
    writeFileSync(join(output, 'stage-download.stderr'), result.stderr);
    const resultJson = JSON.parse(result.stdout);
    const name = '@kairos/issue57-pacote-source-fixture';
    assert.deepEqual(Object.keys(resultJson), [name]);
    assert.equal(resultJson[name].version, '1.0.0');
    assert.equal(resultJson[name].size, packed.length);
    const downloaded = join(stage, `kairos-issue57-pacote-source-fixture-1.0.0-${stageId}.tgz`);
    assert.equal(hashFile(downloaded), sha(packed));
    receipt.stage_download = { argv, cwd: stage, exit_code: 0, signal: null, downloaded_sha256: hashFile(downloaded),
      stdout_sha256: sha(result.stdout), stderr_sha256: sha(result.stderr) };
  });
  await new Promise(resolveClose => server.close(resolveClose));
  server = null;
  const requestsBeforeReplay = requests;
  await operation('offline-cache-extract-with-server-stopped', async () => {
    const destination = join(work, 'offline-extract');
    await pacote.extract(url, destination, { ...opts, integrity, offline: true });
    extracts.offline = verifyExtracted(destination);
    assert.equal(requests, requestsBeforeReplay);
  });
  receipt.http = { requests_before_replay: requestsBeforeReplay, requests_after_replay: requests, server_stopped_before_replay: true };
  const gitEnv = {
    ...process.env, GIT_AUTHOR_DATE: '2026-12-19T00:00:00Z', GIT_COMMITTER_DATE: '2026-12-19T00:00:00Z',
  };
  receipt.git_commands = [];
  const git = args => {
    const argv = ['git', '-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgSign=false', ...args];
    const result = spawnSync(argv[0], argv.slice(1),
      { cwd: directory, env: gitEnv, encoding: 'utf8', timeout: 20000, maxBuffer: 1024 * 1024 });
    const stem = `git-${receipt.git_commands.length + 1}`;
    writeFileSync(join(output, `${stem}.stdout`), result.stdout || '');
    writeFileSync(join(output, `${stem}.stderr`), result.stderr || '');
    receipt.git_commands.push({ argv, cwd: directory, exit_code: result.status,
      signal: result.signal, error: result.error ? String(result.error) : null,
      stdout: `${stem}.stdout`, stdout_sha256: sha(result.stdout || ''),
      stderr: `${stem}.stderr`, stderr_sha256: sha(result.stderr || '') });
    assert.equal(result.error, undefined);
    assert.equal(result.signal, null);
    assert.equal(result.status, 0);
    return result.stdout;
  };
  git(['init', '--initial-branch=main']);
  git(['add', '--', 'package.json', ...Object.keys(expected)]);
  git(['-c', 'user.name=Kairos fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-m', 'Local benign source fixture']);
  const commit = git(['rev-parse', 'HEAD']).trim();
  assert.match(commit, /^[0-9a-f]{40}$/);
  const gitSpec = `git+${pathToFileURL(directory).href}#${commit}`;
  receipt.git = { commit, spec: gitSpec };
  await operation('git-exact-commit-extract', async () => {
    const destination = join(work, 'git-extract');
    await pacote.extract(gitSpec, destination, opts);
    extracts.git = verifyExtracted(destination);
  });
  assert.deepEqual(extracts.file, extracts.http);
  assert.deepEqual(extracts.file, extracts.offline);
  assert.deepEqual(extracts.file, extracts.git);
  receipt.semantic_file_hashes = extracts;
  assert.equal(hashFile(lock), profile.lock_sha256);
  for (const [relative, expectedHash] of Object.entries(sourceHashes)) {
    assert.equal(hashFile(join(tools, 'node_modules', relative)), expectedHash);
  }
  const finalIdentityOutput = execFileSync(process.execPath, [join(tools, 'validate_npm_cli.mjs')],
    { cwd: root, encoding: 'utf8', timeout: 30000 });
  receipt.final_identity_validation_sha256 = sha(finalIdentityOutput);
  receipt.status = 'passed';
} catch (error) {
  receipt.error = String(error?.stack || error);
  process.exitCode = 1;
} finally {
  if (server) await new Promise(resolveClose => server.close(resolveClose));
  receipt.finished_at = new Date().toISOString();
  saveJson('pacote-source-qualification.json', receipt);
  console.log(JSON.stringify({ status: receipt.status, receipt: join(output, 'pacote-source-qualification.json') }));
  rmSync(work, { recursive: true, force: true });
}
