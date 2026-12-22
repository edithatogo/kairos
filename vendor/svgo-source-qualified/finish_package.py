#!/usr/bin/env python3
"""Add deterministic provenance and licence notices to a built private SVGO tree."""
import argparse
import hashlib
import json
from pathlib import Path

BASE = "5765cbe4e0a930dca648c6b81d335b1522cd7375"
UPSTREAM_PATCH = "6fb9776992e1a480b88db8a13713317662fe470c"


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def finish(source):
    source = source.resolve()
    manifest = json.loads((source / "package.json").read_text())
    if (manifest["name"], manifest["version"], manifest["private"], manifest["license"]) != (
        "svgo", "4.1.0+kairos.1", True, "MIT"
    ):
        raise RuntimeError("Private package identity changed")
    packages = {}
    notices = {}

    def visit(directory):
        directory = directory.resolve()
        data = json.loads((directory / "package.json").read_text())
        key = data["name"] + "@" + data["version"]
        if key in packages:
            return
        licences = sorted(p for p in directory.iterdir() if p.is_file()
                          and p.name.lower().startswith(("license", "licence", "copying")))
        if not licences:
            raise RuntimeError("Missing licence notice: " + key)
        packages[key] = {"name": data["name"], "version": data["version"],
                         "license": data.get("license"),
                         "license_files": {p.name: digest(p) for p in licences}}
        notices[key] = "\n\n".join(p.read_text() for p in licences)
        for name in data.get("dependencies", {}):
            dependency = directory.parent / name
            if name.startswith("@"):
                dependency = directory.parent.parent / name
            if not (dependency / "package.json").is_file():
                dependency = source / "node_modules" / name
            if not (dependency / "package.json").is_file():
                raise RuntimeError("Unresolved runtime dependency: " + name)
            visit(dependency)

    for name in manifest["dependencies"]:
        visit(source / "node_modules" / name)
    for expected in ("css-select@7.0.0", "css-what@8.1.0", "source-map-js@1.2.2"):
        if expected not in packages:
            raise RuntimeError("Missing qualified runtime dependency: " + expected)
    if any(key.startswith("source-map-js@") and key != "source-map-js@1.2.2"
           for key in packages):
        raise RuntimeError("Unexpected source-map-js in bundle source")
    notices_text = "Private SVGO build: notices for all runtime source dependencies.\n"
    for key in sorted(packages):
        notices_text += "\n\n=== " + key + " (" + str(packages[key]["license"]) + ") ===\n\n"
        notices_text += notices[key].rstrip() + "\n"
    (source / "KAIROS-THIRD-PARTY-LICENSES.txt").write_text(notices_text)
    provenance = {
        "schema_version": 1,
        "identity": {"name": "svgo", "version": "4.1.0+kairos.1", "private": True},
        "upstream": {"repository": "https://github.com/svg/svgo", "tag": "v4.1.0",
                     "commit": BASE, "registry_integrity": manifest["kairosPatch"]["upstream_registry_integrity"]},
        "patch": {"pull_request": "https://github.com/svg/svgo/pull/2357", "commit": UPSTREAM_PATCH},
        "additional_repair": {"source-map-js": "1.2.2", "reason": "Use the existing website's fixed source-map version in rebuilt bundles."},
        "qualification_toolchain": {"node": "26.13.1", "pnpm": "10.34.5", "npm_pack": "11.20.0"},
        "source_inputs": {name: digest(source / name) for name in
                          ["package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", "rollup.config.js", "LICENSE"]},
        "rebuilt_exports": {name: digest(source / name) for name in
                            ["lib/version.js", "dist/svgo-node.cjs", "dist/svgo.browser.js",
                             "types/lib/svgo-node.d.ts", "types/lib/svgo.d.ts"]},
        "runtime_source_packages": {key: packages[key] for key in sorted(packages)},
        "notice": "Private local repair built from exact upstream source. This is not an official upstream release or package publication.",
    }
    (source / "KAIROS-PROVENANCE.json").write_text(json.dumps(provenance, indent=2) + "\n")
    return provenance


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    args = parser.parse_args()
    print(json.dumps(finish(args.source), indent=2))
