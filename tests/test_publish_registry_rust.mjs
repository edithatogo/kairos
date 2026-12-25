import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

const helper = path.resolve("scripts/release/publish-registry.mjs");
const validator = path.resolve("scripts/validation/validate-publication-readiness.mjs");
const sourceRoot = process.cwd();

function fixture(t, metadata = {
  workspace_members: ["types-id", "private-id", "restricted-id"],
  packages: [
    { id: "types-id", name: "kairo-ecs-types", version: "0.1.0", publish: null },
    { id: "private-id", name: "private-crate", version: "0.1.0", publish: [] },
    { id: "restricted-id", name: "restricted-crate", version: "0.1.0", publish: ["internal"] },
    { id: "outside-id", name: "outside-crate", version: "0.1.0", publish: null },
  ],
}, failMetadata = false) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "kairos-publish-scope-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const bin = path.join(root, "bin");
  fs.mkdirSync(bin);
  fs.mkdirSync(path.join(root, "packaging"));
  fs.writeFileSync(path.join(root, "packaging/publication-registry-manifest.json"),
    JSON.stringify({ registries: [{ ecosystem: "rust" }] }));
  const metadataPath = path.join(root, "metadata.json");
  const callsPath = path.join(root, "publish-args.txt");
  fs.writeFileSync(metadataPath, JSON.stringify(metadata));
  fs.writeFileSync(path.join(bin, "cargo"), `#!/bin/sh
if [ "$1" = metadata ]; then
  if [ "$KAIROS_TEST_METADATA_FAIL" = 1 ]; then exit 1; fi
  cat "$KAIROS_TEST_METADATA"; exit 0
fi
if [ "$1" = publish ]; then printf '%s\\n' "$@" > "$KAIROS_TEST_CALLS"; exit 0; fi
exit 2
`, { mode: 0o700 });
  const env = { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}`,
    KAIROS_TEST_METADATA: metadataPath, KAIROS_TEST_CALLS: callsPath,
    KAIROS_TEST_METADATA_FAIL: failMetadata ? "1" : "0" };
  return {
    run(args) {
      return spawnSync(process.execPath, [helper, ...args], { cwd: root, env, encoding: "utf8" });
    },
    published() {
      return fs.existsSync(callsPath);
    },
    publishArgs() {
      return fs.readFileSync(callsPath, "utf8").trim().split("\n");
    },
  };
}

const base = ["--mode", "publish", "--ecosystem", "rust", "--version", "0.1.0"];

test("Rust publication requires an explicit package", (t) => {
  const f = fixture(t);
  const result = f.run(base);
  assert.notEqual(result.status, 0);
  assert.equal(f.published(), false);
});

test("Rust publication rejects a mismatched version before invoking publish", (t) => {
  const f = fixture(t);
  const result = f.run(["--mode", "publish", "--ecosystem", "rust", "--version", "9.8.7",
    "--rust-package", "kairo-ecs-types"]);
  assert.notEqual(result.status, 0);
  assert.equal(f.published(), false);
});

test("Rust publication rejects nonmembers and nonpublishable packages", (t) => {
  for (const name of ["outside-crate", "private-crate", "restricted-crate", "missing-crate"]) {
    const f = fixture(t);
    const result = f.run([...base, "--rust-package", name]);
    assert.notEqual(result.status, 0, name);
    assert.equal(f.published(), false, name);
  }
});

test("Rust publication targets exactly the requested package and version", (t) => {
  const f = fixture(t);
  const result = f.run([...base, "--rust-package", "kairo-ecs-types"]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(f.publishArgs(), ["publish", "--locked", "--package", "kairo-ecs-types", "--registry", "crates-io"]);
});

test("Rust dry run targets the same package and retains the lock gate", (t) => {
  const f = fixture(t);
  const result = f.run(["--mode", "dry-run", "--ecosystem", "rust", "--version", "0.1.0",
    "--rust-package", "kairo-ecs-types"]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(f.publishArgs(), ["publish", "--dry-run", "--locked", "--package", "kairo-ecs-types", "--registry", "crates-io"]);
});

test("Rust publication fails closed on invalid workspace metadata", (t) => {
  const f = fixture(t, { workspace_members: [], packages: "invalid" });
  const result = f.run([...base, "--rust-package", "kairo-ecs-types"]);
  assert.notEqual(result.status, 0);
  assert.equal(f.published(), false);
});

test("Rust publication fails closed if Cargo metadata fails", (t) => {
  const f = fixture(t, undefined, true);
  const result = f.run([...base, "--rust-package", "kairo-ecs-types"]);
  assert.notEqual(result.status, 0);
  assert.equal(f.published(), false);
});

test("publication policy rejects a workspace-wide manifest or an unwired test gate", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "kairos-publish-policy-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const files = ["packaging/publication-registry-manifest.json", ".github/workflows/registry-publish.yml",
    "scripts/release/publish-registry.mjs", "conductor/quality-gates.md", "conductor/code-health.md"];
  for (const file of files) {
    const destination = path.join(root, file);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(path.join(sourceRoot, file), destination);
  }
  const run = () => spawnSync(process.execPath, [validator], { cwd: root, encoding: "utf8" });
  assert.equal(run().status, 0);

  const manifestPath = path.join(root, files[0]);
  const originalManifest = fs.readFileSync(manifestPath, "utf8");
  const manifest = JSON.parse(originalManifest);
  manifest.registries.find((entry) => entry.ecosystem === "rust").publish = "cargo publish --workspace";
  fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  assert.notEqual(run().status, 0);
  fs.writeFileSync(manifestPath, originalManifest);

  const workflowPath = path.join(root, files[1]);
  const workflow = fs.readFileSync(workflowPath, "utf8");
  fs.writeFileSync(workflowPath, workflow.replace("node --test tests/test_publish_registry_rust.mjs", "node --version"));
  assert.notEqual(run().status, 0);
});
