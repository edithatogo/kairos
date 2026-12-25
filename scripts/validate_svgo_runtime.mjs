import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const archiveSha256 = '34f8f2e9b37f3f40b6fe79a613398abd7dca4fb9696ac53caaa8e4e6b459f769';
export const provenanceSha256 = 'fcebfd58fdc72fbd49bf35bf9001b509c6e0442929424a5566b8c1478c35e5aa';
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const json = path => JSON.parse(readFileSync(path, 'utf8'));

function noAliasedAncestry(path, boundary) {
  const base = resolve(boundary);
  assert.ok(lstatSync(base).isDirectory() && !lstatSync(base).isSymbolicLink(), 'source boundary must be a regular directory');
  assert.equal(relative(realpathSync(base), base), '', 'aliased source boundary ancestry');
  const local = relative(base, resolve(path));
  assert.ok(!isAbsolute(local) && local !== '..' && !local.startsWith('../') && !local.startsWith('..\\'), 'source path escaped its boundary');
  let current = base;
  for (const part of local.split(sep).filter(Boolean)) {
    current = join(current, part);
    assert.ok(!lstatSync(current).isSymbolicLink(), `aliased source ancestry: ${current}`);
  }
}

function regularFile(path, boundary) {
  noAliasedAncestry(path, boundary);
  assert.ok(lstatSync(path).isFile() && !lstatSync(path).isSymbolicLink(), `regular file required: ${path}`);
  const local = relative(realpathSync(boundary), realpathSync(path));
  assert.ok(!isAbsolute(local) && local !== '..' && !local.startsWith('../') && !local.startsWith('..\\'), 'source path escaped its package');
  return readFileSync(path);
}

export function validatePackagePayload(packageRoot, pins) {
  assert.ok(lstatSync(packageRoot).isDirectory() && !lstatSync(packageRoot).isSymbolicLink(), 'installed SVGO must be a regular package directory');
  for (const [name, expected] of Object.entries(pins.payload_sha256)) {
    assert.ok(!isAbsolute(name) && !name.split('/').includes('..'), 'invalid payload path');
    assert.equal(sha256(regularFile(join(packageRoot, ...name.split('/')), packageRoot)), expected, `SVGO payload digest drift: ${name}`);
  }
  const manifest = json(join(packageRoot, 'package.json'));
  assert.deepEqual([manifest.name, manifest.version, manifest.private, manifest.license], ['svgo', '4.1.0+kairos.1', true, 'MIT']);
  assert.equal(manifest.dependencies['css-select'], '^7.0.0');
  assert.equal(manifest.dependencies['css-what'], '^8.1.0');
  assert.deepEqual(manifest.exports['.'].import, './lib/svgo-node.js');
  assert.deepEqual(manifest.exports['.'].require, './dist/svgo-node.cjs');
  assert.deepEqual(manifest.exports['./browser'].import, './dist/svgo.browser.js');
  const provenance = json(join(packageRoot, 'KAIROS-PROVENANCE.json'));
  assert.equal(provenance.upstream.commit, '5765cbe4e0a930dca648c6b81d335b1522cd7375');
  assert.equal(provenance.patch.commit, '6fb9776992e1a480b88db8a13713317662fe470c');
  for (const key of ['css-select@7.0.0', 'css-what@8.1.0', 'source-map-js@1.2.2']) {
    assert.ok(provenance.runtime_source_packages[key], `fixed bundled source missing: ${key}`);
  }
  assert.ok(!Object.keys(provenance.runtime_source_packages).some(key => /^css-what@7\.|^css-select@6\.|^source-map-js@1\.2\.1$/.test(key)), 'obsolete parser in compiled source provenance');
  for (const [name, expected] of Object.entries(provenance.rebuilt_exports)) {
    assert.equal(sha256(regularFile(join(packageRoot, name), packageRoot)), expected, `rebuilt export digest drift: ${name}`);
  }
  return provenance;
}

export function validateSvgoRuntime(repoRoot = root) {
  const kit = join(repoRoot, 'vendor/svgo-source-qualified');
  const provenanceBytes = regularFile(join(kit, 'provenance.json'), repoRoot);
  assert.equal(sha256(provenanceBytes), provenanceSha256, 'SVGO provenance digest drift');
  const pins = JSON.parse(provenanceBytes);
  assert.equal(pins.archive_filename, 'svgo-4.1.0+kairos.1.tgz');
  assert.equal(pins.archive_sha256, archiveSha256);
  const archive = regularFile(join(repoRoot, 'vendor', pins.archive_filename), repoRoot);
  assert.equal(sha256(archive), archiveSha256, 'private SVGO archive digest drift');
  const integrity = 'sha512-' + createHash('sha512').update(archive).digest('base64');
  assert.equal(integrity, pins.archive_integrity);
  for (const [name, expected] of Object.entries(pins.build_inputs_sha256)) {
    assert.equal(sha256(regularFile(join(kit, name), repoRoot)), expected, `SVGO build input digest drift: ${name}`);
  }
  const website = join(repoRoot, 'website');
  const manifest = json(join(website, 'package.json'));
  assert.equal(manifest.dependencies.svgo, 'file:../vendor/' + pins.archive_filename);
  assert.equal(manifest.overrides.svgo, '$svgo');
  const lock = json(join(website, 'package-lock.json'));
  const locked = lock.packages['node_modules/svgo'];
  assert.equal(locked.version, '4.1.0+kairos.1');
  assert.equal(locked.resolved, manifest.dependencies.svgo);
  assert.equal(locked.integrity, integrity);
  for (const [name, record] of Object.entries(lock.packages)) {
    if (name.endsWith('/css-what')) assert.equal(record.version, '8.1.0');
    if (name.endsWith('/css-select')) assert.equal(record.version, '7.0.0');
  }
  const packageRoot = join(website, 'node_modules/svgo');
  noAliasedAncestry(packageRoot, repoRoot);
  const installed = validatePackagePayload(packageRoot, pins);
  const consumerRequire = createRequire(join(website, 'package.json'));
  assert.equal(realpathSync(consumerRequire.resolve('svgo')), realpathSync(join(packageRoot, 'dist/svgo-node.cjs')));
  const packageRequire = createRequire(join(packageRoot, 'package.json'));
  const resolvedDependencies = {};
  for (const [name, version] of Object.entries({ 'css-select': '7.0.0', 'css-what': '8.1.0', 'source-map-js': '1.2.2' })) {
    let directory = dirname(realpathSync(packageRequire.resolve(name)));
    while (!existsSync(join(directory, 'package.json'))) {
      const parent = dirname(directory);
      assert.notEqual(parent, directory, `unresolved installed package: ${name}`);
      directory = parent;
    }
    const metadata = JSON.parse(regularFile(join(directory, 'package.json'), website));
    assert.deepEqual([metadata.name, metadata.version], [name, version], `installed parser identity drift: ${name}`);
    const lockPath = relative(website, directory).split('\\').join('/');
    assert.equal(lock.packages[lockPath]?.version, version, `installed parser is outside locked resolution: ${name}`);
    assert.ok(lock.packages[lockPath].resolved.startsWith(`https://registry.npmjs.org/${name}/`));
    assert.match(lock.packages[lockPath].integrity, /^sha512-/);
    resolvedDependencies[name] = { version, lockPath, integrity: lock.packages[lockPath].integrity };
  }
  return { packageRoot, pins, sourceProvenance: installed, archiveSha256, resolvedDependencies, payloadFiles: Object.keys(pins.payload_sha256).length };
}

if (process.argv[1] && existsSync(process.argv[1]) &&
    realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const { archiveSha256, payloadFiles, resolvedDependencies } = validateSvgoRuntime();
  console.log(JSON.stringify({ archiveSha256, payloadFiles, resolvedDependencies }));
}
