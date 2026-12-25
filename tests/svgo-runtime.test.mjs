import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { root, validatePackagePayload, validateSvgoRuntime } from '../scripts/validate_svgo_runtime.mjs';

const checked = validateSvgoRuntime();
const require = createRequire(join(root, 'website/package.json'));
const esm = await import(pathToFileURL(join(checked.packageRoot, 'lib/svgo-node.js')));
const cjs = require('svgo');
const browserModule = await import(pathToFileURL(join(checked.packageRoot, 'dist/svgo.browser.js')));
const output = join(root, 'artifacts/svgo-runtime');
mkdirSync(output, { recursive: true });

// Ordinary SVG/selector inputs, with independent expected outputs.
function exercise(api) {
  const element = (name, attributes = {}, children = []) => ({ type: 'element', name, attributes, children });
  const ast = { type: 'root', children: [element('svg', {}, [element('g', { id: 'group' }, [
    element('rect', { id: 'first', 'data-kind': 'wide', class: 'hot' }),
    element('circle', { id: 'middle', class: 'cold' }),
    element('rect', { id: 'last', 'data-kind': 'narrow', class: 'hot', hidden: '' }),
  ])])] };
  const selectors = ['g > rect', '#middle', 'rect[data-kind="wide"]', 'rect:not([hidden])', 'g > rect + circle', 'rect:first-child'];
  const cases = [
    { input: '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0h10v10H0z"/></svg>', options: { plugins: [] } },
    { input: '<svg><g><rect data-keep="yes" fill="red" stroke="blue"/><circle fill="red"/></g></svg>', options: { plugins: [{ name: 'removeAttributesBySelector', params: { selector: 'g > rect[data-keep]', attributes: ['fill', 'stroke'] } }] } },
    { input: '<svg><style>.hot{fill:red}#middle{stroke:blue}</style><rect class="hot" width="10" height="10"/><circle id="middle" r="5"/></svg>', options: { plugins: [{ name: 'inlineStyles', params: { onlyMatchedOnce: false } }] } },
    { input: '<svg width="20" height="20" xmlns="http://www.w3.org/2000/svg"><g fill="#ff0000"><rect x="0" y="0" width="10" height="10"/><circle cx="15" cy="15" r="2"/></g></svg>', options: { multipass: true } },
  ];
  return { version: api.VERSION, matches: selectors.map(selector => api.querySelectorAll(ast, selector).map(n => n.attributes.id)), single: api.querySelector(ast, '#middle').attributes.id, outputs: cases.map(item => api.optimize(item.input, item.options).data) };
}

const expected = {
  version: '4.1.0+kairos.1',
  matches: [['first', 'last'], ['middle'], ['first'], ['first'], ['middle'], ['first']],
  single: 'middle',
  outputs: [
    '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0h10v10H0z"/></svg>',
    '<svg><g><rect data-keep="yes"/><circle fill="red"/></g></svg>',
    '<svg><rect width="10" height="10" style="fill:red"/><circle r="5" style="stroke:blue"/></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><g fill="red"><path d="M0 0h10v10H0z"/><circle cx="15" cy="15" r="2"/></g></svg>',
  ],
};

test('same-name installed SVGO retains exact archive, source and all payload identities', () => {
  assert.equal(checked.payloadFiles, 156);
  assert.equal(checked.sourceProvenance.runtime_source_packages['source-map-js@1.2.2'].version, '1.2.2');
});

test('SVGO payload checks reject modified distributions, metadata and aliased source paths', () => {
  const scratch = mkdtempSync(join(tmpdir(), 'svgo-payload-'));
  try {
    cpSync(checked.packageRoot, join(scratch, 'package'), { recursive: true });
    const changed = join(scratch, 'package/dist/svgo.browser.js');
    writeFileSync(changed, readFileSync(changed, 'utf8') + '\n// benign changed-file marker\n');
    assert.throws(() => validatePackagePayload(join(scratch, 'package'), checked.pins), /payload digest drift/);
    const metadataRepo = join(scratch, 'metadata-repo');
    mkdirSync(join(metadataRepo, 'vendor'), { recursive: true });
    cpSync(join(root, 'vendor/svgo-source-qualified'), join(metadataRepo, 'vendor/svgo-source-qualified'), { recursive: true });
    const metadataPath = join(metadataRepo, 'vendor/svgo-source-qualified/provenance.json');
    const modifiedPins = JSON.parse(readFileSync(metadataPath, 'utf8'));
    modifiedPins.payload_sha256['dist/svgo.browser.js'] = '0'.repeat(64);
    writeFileSync(metadataPath, JSON.stringify(modifiedPins, null, 2) + '\n');
    assert.throws(() => validateSvgoRuntime(metadataRepo), /provenance digest drift/);
    if (process.platform !== 'win32') {
      const linkedRepo = join(scratch, 'linked-repo');
      mkdirSync(linkedRepo);
      symlinkSync(join(root, 'vendor'), join(linkedRepo, 'vendor'), 'dir');
      assert.throws(() => validateSvgoRuntime(linkedRepo), /aliased source ancestry/);
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

test('ESM, CommonJS and browser module retain normal SVG and CSS selector behavior', () => {
  for (const api of [esm, cjs, browserModule]) assert.deepEqual(exercise(api), expected);
  writeFileSync(join(output, 'node-receipt.json'), JSON.stringify({ status: 'passed', scope: 'Node exports only; browser proof is separate', node: process.version, archiveSha256: checked.archiveSha256, results: expected }, null, 2) + '\n');
});

test('actual browser executes the rebuilt SVG module and normal selector fixtures', async () => {
  const docsRequire = createRequire(join(root, 'tools/docs-quality-node-tools/package.json'));
  const puppeteer = docsRequire('puppeteer');
  const configuration = process.env.MERMAID_PUPPETEER_CONFIG || join(root, '.mermaid-puppeteer.json');
  const options = JSON.parse(readFileSync(configuration, 'utf8'));
  const browser = await puppeteer.launch({ headless: true, ...options });
  try {
    const page = await browser.newPage();
    const result = await page.evaluate(async ({ source, contract }) => {
      const url = URL.createObjectURL(new Blob([source], { type: 'application/javascript' }));
      try {
        const api = await import(url);
        return (0, eval)(`(${contract})`)(api);
      } finally { URL.revokeObjectURL(url); }
    }, { source: readFileSync(join(checked.packageRoot, 'dist/svgo.browser.js'), 'utf8'), contract: exercise.toString() });
    assert.deepEqual(result, expected);
    writeFileSync(join(output, 'browser-receipt.json'), JSON.stringify({ status: 'passed', node: process.version, browser: await browser.version(), archiveSha256: checked.archiveSha256, results: result }, null, 2) + '\n');
  } finally { await browser.close(); }
});
