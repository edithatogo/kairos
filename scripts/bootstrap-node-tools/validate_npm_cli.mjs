import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ALIAS = '@careops/http-cache-semantics-kairos-prototype';
const ALIAS_VERSION = '0.1.0';
const LICENSE = 'BSD-2-Clause';
const INDEX_SHA256 = 'ed6c1faabbe21f7bfef09ce258392cf181678149237a67ce492308a46ca6620c';
const LICENSE_SHA256 = 'ab868ad5a2ef5068560d9cd3b2180ec63c140bb4c5cae1ba779d300a0ac74fa3';
const ARCHIVE_SHA256 = 'fbd36545bda6d9cd7da805cff6967f96ca2f7f9c59b45e79f97a3e129eec7485';
const ARCHIVE_SRI = 'sha512-MtoYfkkiGt+8PL2ax7Gb7IQuIXfKIiR4Wde5aoC9h6BupT33oitaV4I+4DXVJqk1JLTVAQisOJrp9BVbQ5Ipsw==';
const NPM_ARCHIVE_SHA256 = '507a8792d8d16046b59bacf05fa3f74449f389b3c00ce38bcd20f7757cf1d2aa';
const NPM_PACKAGE_SHA256 = '1abde8f721b5dacae40cc980d52b26e5cc6c415f63d75a4a279a2f8e10adc32c';
const NPM_CLI_SHA256 = '8e5f6f3429f8cdbe693cdc29904e9d5a7b127a494bd15c804bd54c7403bfcbe7';
const LOCK_SHA256 = 'aea4d08b166cc4d00101d978319081374d2d7fa8309149d0f9a9984ebf17a8c2';
const POSTCSS_PARSER = 'postcss-selector-parser';
const POSTCSS_PARSER_VERSION = '7.1.7';
const POSTCSS_PARSER_SRI = 'sha512-wWBro/7hJ40ye6TPiXkUQoXKCw23xSsjriUvqd7Uls9Sso3oLiON1flc18cCdnjgCRXw4fBVqUJJeOdDTh3P3g==';
const POSTCSS_PARSER_RESOLVED = 'https://registry.npmjs.org/postcss-selector-parser/-/postcss-selector-parser-7.1.7.tgz';
const MANIFEST_OVERRIDE = 'file:../../../../vendor/http-cache-semantics-kairos-prototype-0.1.0.tgz';
const LOCK_RESOLVED = 'file:../../vendor/http-cache-semantics-kairos-prototype-0.1.0.tgz';
const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const repositoryRoot = resolve(scriptDirectory, '../..');
const TAR8_MANIFEST_SHA256 = '914b5a26e437947fbfc199e1c7e8edb0a350cff722425033d5267cd845b98bea';
const TAR8_PROVENANCE_SHA256 = '7af1e2e3f661c22b93bac91f1c472210069bf4aff76d34be000f74aa13cc8e56';
const TAR8_CONSUMERS = [
  ['npm', '12.2.3', '^8.1.6', 'npm/package.json'],
  ['node-gyp', '13.2.0', '^8.0.2', 'node-gyp/package.json'],
  ['pacote', '22.0.2', '^8.1.6', 'npm/node_modules/pacote/package.json'],
  ['libnpmdiff', '9.0.5', '^8.1.6', 'npm/node_modules/libnpmdiff/package.json'],
];

function sha256(data) {
  return createHash('sha256').update(data).digest('hex');
}

function sri512(data) {
  return `sha512-${createHash('sha512').update(data).digest('base64')}`;
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function assertNoSymlinkPath(root, target, expectedType) {
  const rootPath = resolve(root);
  const targetPath = resolve(target);
  const rel = relative(rootPath, targetPath);
  assert.ok(rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel),
    `path escapes approved root: ${targetPath}`);
  let current = rootPath;
  const rootInfo = lstatSync(current);
  assert.ok(!rootInfo.isSymbolicLink() && rootInfo.isDirectory(), 'approved root must be a real directory');
  for (const part of rel.split(sep).filter(Boolean)) {
    current = join(current, part);
    const info = lstatSync(current);
    assert.ok(!info.isSymbolicLink(), `symlink is forbidden: ${current}`);
    if (current === targetPath) {
      if (expectedType === 'directory') assert.ok(info.isDirectory(), `expected directory: ${current}`);
      if (expectedType === 'file') assert.ok(info.isFile(), `expected regular file: ${current}`);
    }
  }
  return targetPath;
}

function findHcsDirectories(nodeModulesRoot) {
  const found = [];
  const pending = [nodeModulesRoot];
  while (pending.length) {
    const directory = pending.pop();
    for (const entry of readdirSync(directory)) {
      const child = join(directory, entry);
      const info = lstatSync(child);
      if (basename(child) === 'http-cache-semantics') found.push(child);
      if (info.isDirectory() && !info.isSymbolicLink()) pending.push(child);
    }
  }
  return found;
}

function findPackageDirectories(nodeModulesRoot, packageName) {
  const found = [];
  const pending = [nodeModulesRoot];
  while (pending.length) {
    const directory = pending.pop();
    for (const entry of readdirSync(directory)) {
      const child = join(directory, entry);
      const info = lstatSync(child);
      if (basename(child) === packageName) found.push(child);
      if (info.isDirectory() && !info.isSymbolicLink()) pending.push(child);
    }
  }
  return found;
}

function validateInstalledPrivateHcs(root) {
  const rootPath = resolve(root);
  const toolsDirectory = resolve(rootPath, 'scripts/bootstrap-node-tools');
  const nodeModulesRoot = join(toolsDirectory, 'node_modules');
  const hcsDirectory = join(nodeModulesRoot, 'http-cache-semantics');
  const packagePath = join(hcsDirectory, 'package.json');
  const indexPath = join(hcsDirectory, 'index.js');
  const licensePath = join(hcsDirectory, 'LICENSE');
  const archivePath = join(rootPath, 'vendor/http-cache-semantics-kairos-prototype-0.1.0.tgz');

  assertNoSymlinkPath(rootPath, toolsDirectory, 'directory');
  assertNoSymlinkPath(rootPath, nodeModulesRoot, 'directory');
  assertNoSymlinkPath(rootPath, hcsDirectory, 'directory');
  for (const path of [packagePath, indexPath, licensePath, archivePath]) {
    assertNoSymlinkPath(rootPath, path, 'file');
  }

  const manifest = readJson(packagePath);
  assert.deepEqual(
    [manifest.name, manifest.version, manifest.private, manifest.license],
    [ALIAS, ALIAS_VERSION, true, LICENSE],
    'installed HCS package must preserve the private alias identity and BSD license',
  );
  assert.equal(sha256(readFileSync(indexPath)), INDEX_SHA256, 'installed HCS source digest mismatch');
  assert.equal(sha256(readFileSync(licensePath)), LICENSE_SHA256, 'installed HCS license digest mismatch');

  const archive = readFileSync(archivePath);
  assert.equal(sha256(archive), ARCHIVE_SHA256, 'canonical HCS archive digest mismatch');
  assert.equal(sri512(archive), ARCHIVE_SRI, 'canonical HCS archive SRI mismatch');

  const packageManifest = readJson(join(toolsDirectory, 'package.json'));
  assert.equal(packageManifest.overrides?.['http-cache-semantics'], MANIFEST_OVERRIDE,
    'bootstrap package must retain the reviewed relative archive override');
  const lockPath = join(toolsDirectory, 'package-lock.json');
  const lockBytes = readFileSync(lockPath);
  assert.equal(sha256(lockBytes), LOCK_SHA256, 'bootstrap lock differs from the reviewed candidate lock');
  const lock = JSON.parse(lockBytes.toString('utf8'));
  const record = lock.packages?.['node_modules/http-cache-semantics'];
  assert.ok(record && typeof record === 'object', 'bootstrap lock is missing the HCS package record');
  assert.deepEqual(
    [record.name, record.version, record.resolved, record.integrity, record.license,
      record.link ?? false, record.inBundle ?? false],
    [ALIAS, ALIAS_VERSION, LOCK_RESOLVED, ARCHIVE_SRI, LICENSE, false, false],
    'bootstrap lock must bind one regular private HCS package to the canonical archive',
  );

  const hcsDirectories = findHcsDirectories(nodeModulesRoot);
  assert.deepEqual(hcsDirectories, [hcsDirectory],
    'the installed npm tree must contain exactly one HCS directory and no bundled copy');
  return { toolsDirectory, nodeModulesRoot, hcsDirectory, archivePath };
}

function validateConsumers(root, npmPackagePath, mfhPackagePath) {
  const toolsDirectory = resolve(root, 'scripts/bootstrap-node-tools');
  const requireFromNpm = createRequire(npmPackagePath);
  const requireFromMfh = createRequire(mfhPackagePath);
  const glob = requireFromNpm('glob');
  const { minimatch } = requireFromNpm('minimatch');
  assert.equal(requireFromNpm('glob/package.json').version, '14.0.9');
  assert.equal(requireFromNpm('minimatch/package.json').version, '11.0.18');
  assert.deepEqual(glob.globSync('package.jso?', { cwd: dirname(npmPackagePath) }), ['package.json']);
  assert.equal(minimatch('lib/cli.js', 'lib/*.js'), true);

  const expectedIndex = resolve(toolsDirectory, 'node_modules/http-cache-semantics/index.js');
  for (const [name, consumer] of [['npm', requireFromNpm], ['make-fetch-happen', requireFromMfh]]) {
    const resolvedIndex = consumer.resolve('http-cache-semantics');
    assert.equal(resolvedIndex, expectedIndex, `${name} must resolve the installed private HCS index`);
    assert.equal(consumer('http-cache-semantics/package.json').name, ALIAS,
      `${name} must load the private alias manifest`);
  }
}

function validatePostcssParser(root, npmPackagePath, lock) {
  const toolsDirectory = resolve(root, 'scripts/bootstrap-node-tools');
  const nodeModules = join(toolsDirectory, 'node_modules');
  const requireFromNpm = createRequire(npmPackagePath);
  const queryPackagePath = requireFromNpm.resolve('@npmcli/query/package.json');
  assertNoSymlinkPath(root, queryPackagePath, 'file');
  const queryPackage = readJson(queryPackagePath);
  assert.equal(queryPackage.name, '@npmcli/query', 'npm must resolve the reviewed bundled query package');
  assert.equal(queryPackage.version, '5.0.0');
  assert.equal(queryPackage.dependencies?.[POSTCSS_PARSER], '^7.0.0',
    'the bundled npm query package must declare the parser dependency');
  const relativeQueryDirectory = relative(nodeModules, dirname(queryPackagePath));
  assert.ok(relativeQueryDirectory !== '..' && !relativeQueryDirectory.startsWith(`..${sep}`)
    && !isAbsolute(relativeQueryDirectory), 'resolved query package escapes bootstrap node_modules');
  const queryLockPath = `node_modules/${relativeQueryDirectory.split(sep).join('/')}`;
  const queryLockRecord = lock.packages?.[queryLockPath];
  assert.equal(queryLockRecord?.version, '5.0.0', 'npm query runtime path must match the pinned lock record');
  assert.equal(queryLockRecord?.inBundle, true, 'npm query must remain the expected bundled npm dependency');

  const parserPackagePath = createRequire(queryPackagePath).resolve(`${POSTCSS_PARSER}/package.json`);
  assertNoSymlinkPath(root, parserPackagePath, 'file');
  const parserPackage = readJson(parserPackagePath);
  assert.equal(parserPackage.name, POSTCSS_PARSER);
  assert.equal(parserPackage.version, POSTCSS_PARSER_VERSION);

  const records = Object.entries(lock.packages || {}).filter(([path]) =>
    path.startsWith('node_modules/') && path.split('/').at(-1) === POSTCSS_PARSER);
  assert.ok(records.length > 0, 'bootstrap lock is missing the unbundled parser package');
  for (const [path, record] of records) {
    const parts = path.split('/');
    assert.ok(parts.every((part) => part && part !== '.' && part !== '..' && !part.includes('\\')),
      `${path} must be a canonical package-lock path`);
    assert.equal(record.version, POSTCSS_PARSER_VERSION, `${path} must use the reviewed parser version`);
    assert.ok(record.inBundle === undefined || record.inBundle === false, `${path} must not remain bundled`);
    assert.equal(record.resolved, POSTCSS_PARSER_RESOLVED, `${path} registry source mismatch`);
    assert.equal(record.integrity, POSTCSS_PARSER_SRI, `${path} package integrity mismatch`);
  }

  const installedParserDirectories = findPackageDirectories(nodeModules, POSTCSS_PARSER);
  assert.ok(installedParserDirectories.length > 0, 'bootstrap node_modules is missing the parser package');
  for (const parserDirectory of installedParserDirectories) {
    assertNoSymlinkPath(root, parserDirectory, 'directory');
    const installedManifestPath = join(parserDirectory, 'package.json');
    assertNoSymlinkPath(root, installedManifestPath, 'file');
    const installedManifest = readJson(installedManifestPath);
    assert.equal(installedManifest.name, POSTCSS_PARSER);
    assert.equal(installedManifest.version, POSTCSS_PARSER_VERSION,
      'all installed parser copies must use the reviewed version');
    const relativeParserDirectory = relative(nodeModules, parserDirectory);
    assert.ok(relativeParserDirectory !== '..' && !relativeParserDirectory.startsWith(`..${sep}`)
      && !isAbsolute(relativeParserDirectory), 'installed parser escapes bootstrap node_modules');
    const resolvedLockPath = `node_modules/${relativeParserDirectory.split(sep).join('/')}`;
    assert.ok(records.some(([path]) => path === resolvedLockPath),
      'each installed parser copy must match an exact non-bundled lock record');
  }

  const relativeResolvedParser = relative(nodeModules, dirname(parserPackagePath));
  const resolvedLockPath = `node_modules/${relativeResolvedParser.split(sep).join('/')}`;
  assert.ok(records.some(([path]) => path === resolvedLockPath),
    'npm query must resolve the parser through an exact non-bundled lock record');
}

function findTarInstances(nodeModules) {
  const result = [];
  const pending = [nodeModules];
  while (pending.length) {
    const directory = pending.pop();
    for (const entry of readdirSync(directory)) {
      const child = join(directory, entry);
      const info = lstatSync(child);
      if (info.isSymbolicLink()) {
        const parent = dirname(child);
        const packageLocation = basename(parent) === 'node_modules'
          || (basename(parent).startsWith('@') && basename(dirname(parent)) === 'node_modules');
        assert.ok(!packageLocation && basename(child) !== 'tar',
          'bootstrap package directories must not be symlinks');
      } else if (info.isDirectory()) {
        pending.push(child);
      } else if (entry === 'package.json' && info.isFile()) {
        if (readJson(child).name === 'tar') result.push(directory);
      }
    }
  }
  return result.sort();
}

function validateTar8Consumers(root, npmPackagePath, lock) {
  const nodeModules = join(root, 'scripts/bootstrap-node-tools/node_modules');
  const sourceRoot = join(root, 'vendor/npm-tar8');
  const manifestPath = join(sourceRoot, 'manifest.json');
  assertNoSymlinkPath(root, manifestPath, 'file');
  assert.equal(sha256(readFileSync(manifestPath)), TAR8_MANIFEST_SHA256,
    'tar8 patch manifest differs from the reviewed sources');
  const manifest = readJson(manifestPath);
  assert.equal(manifest.patches.length, 10);
  const npmDirectory = dirname(npmPackagePath);
  for (const record of manifest.patches) {
    const source = join(sourceRoot, record.asset);
    const installed = join(npmDirectory, record.target);
    assertNoSymlinkPath(root, source, 'file');
    assertNoSymlinkPath(root, installed, 'file');
    assert.equal(sha256(readFileSync(source)), record.after_sha256,
      `reviewed tar8 source digest differs: ${record.asset}`);
    assert.equal(sha256(readFileSync(installed)), record.after_sha256,
      `installed tar8 consumer source differs: ${record.target}`);
  }
  const provenancePath = join(npmDirectory, 'KAIROS_SOURCE_PATCHES.json');
  assertNoSymlinkPath(root, provenancePath, 'file');
  assert.equal(sha256(readFileSync(provenancePath)), TAR8_PROVENANCE_SHA256,
    'installed npm source provenance changed');
  assert.deepEqual(readJson(provenancePath), manifest.archive_provenance,
    'installed source provenance does not match the pinned manifest');
  const tarDirectory = join(nodeModules, 'tar');
  const tarPackagePath = join(tarDirectory, 'package.json');
  assertNoSymlinkPath(root, tarPackagePath, 'file');
  assert.deepEqual(findTarInstances(nodeModules), [tarDirectory],
    'bootstrap must contain exactly one external tar package and no hidden copies');
  const tar = readJson(tarPackagePath);
  assert.deepEqual([tar.name, tar.version], ['tar', '8.1.10']);
  const lockEntries = Object.entries(lock.packages).filter(([path, entry]) =>
    path.split('node_modules/').pop() === 'tar' || entry.name === 'tar');
  assert.equal(lockEntries.length, 1, 'lock must contain one tar identity');
  const [tarLockPath, tarLock] = lockEntries[0];
  assert.equal(tarLockPath, 'node_modules/tar');
  assert.deepEqual([tarLock.version, tarLock.resolved, tarLock.integrity,
    tarLock.link ?? false, tarLock.inBundle ?? false], [
    '8.1.10', 'https://registry.npmjs.org/tar/-/tar-8.1.10.tgz',
    'sha512-2IlAw0dLp0+kNuJYBrd8mqvIWu7TBJUY3+C0iJW2FvjIKGlzxwVVGN37xrdjvMzCmwxBgDSSYUjJa5LvAvw5Cg==',
    false, false,
  ], 'lock tar identity must be the reviewed external registry package');
  for (const [name, version, range, path] of TAR8_CONSUMERS) {
    const consumerPath = join(nodeModules, path);
    assertNoSymlinkPath(root, consumerPath, 'file');
    const consumer = readJson(consumerPath);
    assert.deepEqual([consumer.name, consumer.version, consumer.dependencies.tar],
      [name, version, range], `installed ${name} tar8 contract drifted`);
    const record = lock.packages[`node_modules/${path.slice(0, -'/package.json'.length)}`];
    assert.ok(record, `${name} is missing from the lock`);
    assert.deepEqual([record.version, record.dependencies.tar], [version, range],
      `locked ${name} tar8 contract drifted`);
    assert.equal(createRequire(consumerPath).resolve('tar/package.json'), tarPackagePath,
      `${name} must resolve the same regular external tar package`);
  }
}

function validateInstalled(root) {
  const { toolsDirectory } = validateInstalledPrivateHcs(root);
  const lock = readJson(join(toolsDirectory, 'package-lock.json'));
  const npmPackagePath = join(toolsDirectory, 'node_modules/npm/package.json');
  assertNoSymlinkPath(root, npmPackagePath, 'file');
  assert.equal(sha256(readFileSync(npmPackagePath)), NPM_PACKAGE_SHA256,
    'installed npm package manifest differs from the pinned npm 12.2.3 artifact');
  const requireFromNpm = createRequire(npmPackagePath);
  const npmPackage = requireFromNpm(npmPackagePath);
  assert.equal(npmPackage.version, '12.2.3');
  validatePostcssParser(resolve(root), npmPackagePath, lock);
  validateTar8Consumers(resolve(root), npmPackagePath, lock);
  const npmCliPath = join(toolsDirectory, 'node_modules/npm/bin/npm-cli.js');
  assertNoSymlinkPath(root, npmCliPath, 'file');
  assert.equal(sha256(readFileSync(npmCliPath)), NPM_CLI_SHA256, 'installed npm CLI digest mismatch');

  const nodeModules = join(toolsDirectory, 'node_modules');
  for (const name of ['make-fetch-happen', 'node-gyp']) {
    const path = requireFromNpm.resolve(`${name}/package.json`);
    assert.equal(dirname(path), join(nodeModules, name), `${name} must resolve as a regular top-level package`);
    assertNoSymlinkPath(root, path, 'file');
  }
  const mfhPackagePath = requireFromNpm.resolve('make-fetch-happen/package.json');
  const mfhPackage = requireFromNpm(mfhPackagePath);
  assert.equal(mfhPackage.version, '16.0.2');
  validateConsumers(resolve(root), npmPackagePath, mfhPackagePath);

  const nodeGypPackagePath = requireFromNpm.resolve('node-gyp/package.json');
  const requireFromNodeGyp = createRequire(nodeGypPackagePath);
  const undiciPackagePath = requireFromNodeGyp.resolve('undici/package.json');
  const undiciPackage = requireFromNodeGyp(undiciPackagePath);
  assert.equal(dirname(undiciPackagePath), join(nodeModules, 'undici'));
  assert.ok(Number(undiciPackage.version.split('.')[0]) >= 8);

  const agentPackagePath = createRequire(mfhPackagePath).resolve('@npmcli/agent/package.json');
  const ipAddressPackagePath = createRequire(agentPackagePath).resolve('ip-address/package.json');
  const ipAddressPackage = createRequire(agentPackagePath)(ipAddressPackagePath);
  assert.equal(dirname(ipAddressPackagePath), join(nodeModules, 'ip-address'));
  assert.equal(ipAddressPackage.version, '10.7.5');

  const braceExpansionPath = createRequire(npmPackagePath).resolve('brace-expansion/package.json');
  const braceExpansionPackage = createRequire(npmPackagePath)(braceExpansionPath);
  assert.equal(dirname(braceExpansionPath), join(nodeModules, 'brace-expansion'));
  assert.equal(braceExpansionPackage.version, '5.0.12');
  return { npmPackagePath, mfhPackagePath };
}

function fixtureRoot() {
  const root = mkdtempSync(join(tmpdir(), 'kairos-bootstrap-hcs-validator-'));
  const tools = join(root, 'scripts/bootstrap-node-tools');
  const nodeModules = join(tools, 'node_modules');
  const hcs = join(nodeModules, 'http-cache-semantics');
  const vendor = join(root, 'vendor');
  mkdirSync(hcs, { recursive: true });
  mkdirSync(vendor, { recursive: true });
  copyFileSync(join(scriptDirectory, 'package.json'), join(tools, 'package.json'));
  copyFileSync(join(scriptDirectory, 'package-lock.json'), join(tools, 'package-lock.json'));
  copyFileSync(join(repositoryRoot, 'vendor/http-cache-semantics-kairos-prototype-0.1.0.tgz'),
    join(vendor, 'http-cache-semantics-kairos-prototype-0.1.0.tgz'));
  for (const name of ['package.json', 'index.js', 'LICENSE']) {
    copyFileSync(join(repositoryRoot, 'vendor/http-cache-semantics-kairos-prototype', name), join(hcs, name));
  }
  return { root, hcs, nodeModules, vendorArchive: join(vendor, 'http-cache-semantics-kairos-prototype-0.1.0.tgz') };
}

function postcssFixtureRoot() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'kairos-bootstrap-postcss-validator-')));
  const nodeModules = join(root, 'scripts/bootstrap-node-tools/node_modules');
  const npmPackagePath = join(nodeModules, 'npm/package.json');
  const queryPackagePath = join(nodeModules, 'npm/node_modules/@npmcli/query/package.json');
  const parserPackagePath = join(nodeModules, 'npm/node_modules/postcss-selector-parser/package.json');
  mkdirSync(dirname(npmPackagePath), { recursive: true });
  mkdirSync(dirname(queryPackagePath), { recursive: true });
  mkdirSync(dirname(parserPackagePath), { recursive: true });
  writeFileSync(npmPackagePath, JSON.stringify({ name: 'npm', version: '12.2.3' }));
  writeFileSync(queryPackagePath, JSON.stringify({
    name: '@npmcli/query',
    version: '5.0.0',
    dependencies: { [POSTCSS_PARSER]: '^7.0.0' },
  }));
  writeFileSync(parserPackagePath, JSON.stringify({
    name: POSTCSS_PARSER,
    version: POSTCSS_PARSER_VERSION,
  }));
  const parserLockPath = 'node_modules/npm/node_modules/postcss-selector-parser';
  const queryLockPath = 'node_modules/npm/node_modules/@npmcli/query';
  const lock = {
    packages: {
      [queryLockPath]: { version: '5.0.0', inBundle: true },
      [parserLockPath]: {
        version: POSTCSS_PARSER_VERSION,
        resolved: POSTCSS_PARSER_RESOLVED,
        integrity: POSTCSS_PARSER_SRI,
      },
    },
  };
  return { root, nodeModules, npmPackagePath, queryPackagePath, parserPackagePath, lock, parserLockPath };
}

function expectPostcssRejected(name, mutate) {
  const fixture = postcssFixtureRoot();
  try {
    mutate(fixture);
    assert.throws(() => validatePostcssParser(fixture.root, fixture.npmPackagePath, fixture.lock), undefined, name);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
}

function runPostcssSelfTests() {
  const fixture = postcssFixtureRoot();
  try {
    validatePostcssParser(fixture.root, fixture.npmPackagePath, fixture.lock);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
  expectPostcssRejected('wrong installed parser version', ({ parserPackagePath }) => {
    writeFileSync(parserPackagePath, JSON.stringify({ name: POSTCSS_PARSER, version: '7.1.4' }));
  });
  expectPostcssRejected('bundled parser lock record', ({ lock, parserLockPath }) => {
    lock.packages[parserLockPath].inBundle = true;
  });
  expectPostcssRejected('wrong parser package integrity', ({ lock, parserLockPath }) => {
    lock.packages[parserLockPath].integrity = 'sha512-wrong';
  });
  expectPostcssRejected('unregistered vulnerable parser copy', ({ nodeModules }) => {
    const path = join(nodeModules, 'other/node_modules/postcss-selector-parser/package.json');
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, JSON.stringify({ name: POSTCSS_PARSER, version: '7.1.4' }));
  });
  expectPostcssRejected('unregistered safe parser copy', ({ nodeModules }) => {
    const path = join(nodeModules, 'other/node_modules/postcss-selector-parser/package.json');
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, JSON.stringify({ name: POSTCSS_PARSER, version: POSTCSS_PARSER_VERSION }));
  });
  expectPostcssRejected('symlink parser directory', ({ nodeModules, parserPackagePath }) => {
    const alias = join(nodeModules, 'other/node_modules/postcss-selector-parser');
    mkdirSync(dirname(alias), { recursive: true });
    symlinkSync(dirname(parserPackagePath), alias, 'dir');
  });
  console.log('postcss-selector-parser query resolution: PASS (6 rejected cases)');
}

function tar8FixtureRoot() {
  const root = mkdtempSync(join(tmpdir(), 'kairos-bootstrap-tar8-validator-'));
  const nodeModules = join(root, 'scripts/bootstrap-node-tools/node_modules');
  const sourceRoot = join(root, 'vendor/npm-tar8');
  mkdirSync(sourceRoot, { recursive: true });
  const originalSources = join(repositoryRoot, 'vendor/npm-tar8');
  copyFileSync(join(originalSources, 'manifest.json'), join(sourceRoot, 'manifest.json'));
  const manifest = readJson(join(sourceRoot, 'manifest.json'));
  for (const record of manifest.patches) {
    const source = join(sourceRoot, record.asset);
    const installed = join(nodeModules, 'npm', record.target);
    mkdirSync(dirname(source), { recursive: true });
    mkdirSync(dirname(installed), { recursive: true });
    copyFileSync(join(originalSources, record.asset), source);
    copyFileSync(source, installed);
  }
  const provenancePath = join(nodeModules, 'npm/KAIROS_SOURCE_PATCHES.json');
  writeFileSync(provenancePath, JSON.stringify(manifest.archive_provenance, null, 2) + '\n');
  const tarPath = join(nodeModules, 'tar/package.json');
  mkdirSync(dirname(tarPath), { recursive: true });
  writeFileSync(tarPath, JSON.stringify({ name: 'tar', version: '8.1.10' }));
  const lock = { packages: {
    'node_modules/tar': {
      version: '8.1.10', resolved: 'https://registry.npmjs.org/tar/-/tar-8.1.10.tgz',
      integrity: 'sha512-2IlAw0dLp0+kNuJYBrd8mqvIWu7TBJUY3+C0iJW2FvjIKGlzxwVVGN37xrdjvMzCmwxBgDSSYUjJa5LvAvw5Cg==',
    },
  } };
  for (const [name, version, range, path] of TAR8_CONSUMERS) {
    const packagePath = join(nodeModules, path);
    mkdirSync(dirname(packagePath), { recursive: true });
    writeFileSync(packagePath, JSON.stringify({ name, version, dependencies: { tar: range } }));
    lock.packages[`node_modules/${path.slice(0, -'/package.json'.length)}`] = {
      version, dependencies: { tar: range },
    };
  }
  return { root, nodeModules, lock, provenancePath, tarPath,
    npmPackagePath: join(nodeModules, 'npm/package.json') };
}

function runTar8SelfTests() {
  const fixture = tar8FixtureRoot();
  try {
    validateTar8Consumers(fixture.root, fixture.npmPackagePath, fixture.lock);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
  const cases = [
    ['altered installed consumer source', f => {
      writeFileSync(join(f.nodeModules, 'npm/lib/utils/tar.js'), 'unreviewed source');
    }],
    ['altered shipped provenance', f => {
      writeFileSync(f.provenancePath, '{}');
    }],
    ['wrong installed consumer range', f => {
      const value = readJson(f.npmPackagePath);
      value.dependencies.tar = '^7.5.22';
      writeFileSync(f.npmPackagePath, JSON.stringify(value));
    }],
    ['wrong locked consumer range', f => {
      f.lock.packages['node_modules/npm/node_modules/pacote'].dependencies.tar = '^7.4.3';
    }],
    ['duplicate nested tar copy', f => {
      const path = join(f.nodeModules, 'npm/node_modules/tar/package.json');
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, JSON.stringify({ name: 'tar', version: '7.5.22' }));
    }],
    ['hidden aliased tar copy', f => {
      const path = join(f.nodeModules, 'another-tar/package.json');
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, JSON.stringify({ name: 'tar', version: '8.1.10' }));
    }],
    ['wrong installed tar version', f => {
      writeFileSync(f.tarPath, JSON.stringify({ name: 'tar', version: '7.5.22' }));
    }],
    ['wrong locked registry identity', f => {
      f.lock.packages['node_modules/tar'].integrity = 'sha512-unreviewed';
    }],
  ];
  for (const [label, mutate] of cases) {
    const current = tar8FixtureRoot();
    try {
      mutate(current);
      assert.throws(() => validateTar8Consumers(current.root, current.npmPackagePath, current.lock),
        undefined, `${label} must be rejected`);
    } finally {
      rmSync(current.root, { recursive: true, force: true });
    }
  }
  console.log('tar8 consumer source and resolution: PASS (8 rejected cases)');
}

function expectRejected(label, mutate) {
  const fixture = fixtureRoot();
  try {
    mutate(fixture);
    assert.throws(() => validateInstalledPrivateHcs(fixture.root), undefined, `${label} must be rejected`);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
}

function runSelfTests() {
  const fixture = fixtureRoot();
  try {
    validateInstalledPrivateHcs(fixture.root);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
  expectRejected('wrong private package name', ({ hcs }) => {
    const path = join(hcs, 'package.json');
    const value = readJson(path); value.name = 'http-cache-semantics'; writeFileSync(path, JSON.stringify(value));
  });
  expectRejected('wrong package version', ({ hcs }) => {
    const path = join(hcs, 'package.json');
    const value = readJson(path); value.version = '4.2.0'; writeFileSync(path, JSON.stringify(value));
  });
  expectRejected('wrong license', ({ hcs }) => {
    const path = join(hcs, 'package.json');
    const value = readJson(path); value.license = 'MIT'; writeFileSync(path, JSON.stringify(value));
  });
  expectRejected('wrong source payload hash', ({ hcs }) => {
    writeFileSync(join(hcs, 'index.js'), 'tampered');
  });
  expectRejected('wrong canonical archive SRI', ({ root }) => {
    const path = join(root, 'scripts/bootstrap-node-tools/package-lock.json');
    const lock = readJson(path);
    lock.packages['node_modules/http-cache-semantics'].integrity = 'sha512-AAAA';
    writeFileSync(path, JSON.stringify(lock));
  });
  expectRejected('symlink package directory', ({ hcs, root }) => {
    const move = `${hcs}.target`; const link = `${hcs}.link`;
    rmSync(hcs, { recursive: true, force: true });
    mkdirSync(move, { recursive: true });
    symlinkSync(move, link, 'dir');
    // Place the forbidden symlink at the package key the validator reads.
    symlinkSync(link, hcs, 'dir');
  });
  expectRejected('residual bundled upstream package', ({ nodeModules }) => {
    const nested = join(nodeModules, 'npm/node_modules/http-cache-semantics');
    mkdirSync(nested, { recursive: true });
    writeFileSync(join(nested, 'index.js'), 'old');
  });
  runPostcssSelfTests();
  runTar8SelfTests();
  console.log('bootstrap HCS validator negative canaries: PASS (7 rejected cases)');
}

if (process.argv.length === 3 && process.argv[2] === '--self-test') {
  runSelfTests();
} else {
  assert.equal(process.argv.length, 2, 'usage: node validate_npm_cli.mjs [--self-test]');
  const root = resolve(repositoryRoot);
  const { npmPackagePath, mfhPackagePath } = validateInstalled(root);
  console.log(`npm 12.2.3 (${npmPackagePath}) and make-fetch-happen 16.0.2 (${mfhPackagePath}) resolve the private HCS archive payload`);
}
