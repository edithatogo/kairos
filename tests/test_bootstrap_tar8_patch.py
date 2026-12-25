"""Offline integrity and path-boundary contracts for the private tar8 patch."""
from __future__ import annotations

from contextlib import contextmanager
import hashlib
import importlib.util
import json
from pathlib import Path
import shutil
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
HELPER = ROOT / "scripts/bootstrap-node-tools/apply_npm_tar8_patch.py"
spec = importlib.util.spec_from_file_location("npm_tar8_patch", HELPER)
helper = importlib.util.module_from_spec(spec)
spec.loader.exec_module(helper)


@contextmanager
def isolated_sources():
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        source = root / "vendor/npm-tar8"
        shutil.copytree(ROOT / "vendor/npm-tar8", source)
        with patch.object(helper, "REPOSITORY_ROOT", root), patch.object(helper, "SOURCE_DIR", source):
            yield root, source


class Tar8SourcePatchTests(unittest.TestCase):
    def test_actual_checked_in_sources_and_licenses_match_pins(self):
        manifest, files = helper.patch_sources()
        self.assertEqual(manifest["schema_version"], 1)
        self.assertEqual(len(manifest["patches"]), 10)
        self.assertEqual(len({record["target"] for record in manifest["patches"]}), 10)
        self.assertEqual(manifest["pacote_source"]["version"], "22.0.2")
        self.assertEqual(json.loads(files["pacote/package.json"])["dependencies"]["tar"], "^8.1.6")
        for record in manifest["patches"]:
            with self.subTest(path=record["target"]):
                self.assertNotEqual(record["before_sha256"], record["after_sha256"])
                self.assertIn(record["upstream_commit"], record["url"])
                self.assertEqual(hashlib.sha256(files[record["asset"]]).hexdigest(), record["after_sha256"])

    def test_wrong_base_repack_is_rejected_before_archive_parsing(self):
        with self.assertRaisesRegex(RuntimeError, "exact reviewed npm repack"):
            helper.apply_tar8_patch(b"unrelated input")

    def test_changed_runtime_source_is_rejected(self):
        with isolated_sources() as (_, source):
            target = source / "cli/lib/utils/tar.js"
            target.write_bytes(target.read_bytes() + b"\n// unreviewed change\n")
            with self.assertRaisesRegex(RuntimeError, "source digest mismatch"):
                helper.patch_sources()

    def test_manifest_change_is_rejected(self):
        with isolated_sources() as (_, source):
            path = source / "manifest.json"
            value = json.loads(path.read_text())
            value["scope"] = "unreviewed source"
            path.write_text(json.dumps(value))
            with self.assertRaisesRegex(RuntimeError, "source digest mismatch: manifest.json"):
                helper.patch_sources()

    def test_package_archive_change_is_rejected(self):
        with isolated_sources() as (_, source):
            (source / "pacote-22.0.2.tgz").write_bytes(b"unreviewed archive")
            with self.assertRaisesRegex(RuntimeError, "source digest mismatch"):
                helper.patch_sources()

    def test_license_change_is_rejected(self):
        with isolated_sources() as (_, source):
            (source / "pacote-LICENSE").write_text("changed")
            with self.assertRaisesRegex(RuntimeError, "source digest mismatch: pacote-LICENSE"):
                helper.patch_sources()

    def test_missing_source_is_rejected(self):
        with isolated_sources() as (_, source):
            (source / "cli/lib/utils/tar.js").unlink()
            with self.assertRaisesRegex(RuntimeError, "missing tar8 source"):
                helper.patch_sources()

    def test_vendor_parent_symlink_is_rejected(self):
        with isolated_sources() as (root, _):
            actual = root / "retained-vendor"
            (root / "vendor").rename(actual)
            (root / "vendor").symlink_to(actual, target_is_directory=True)
            with self.assertRaisesRegex(RuntimeError, "ancestry must contain real directories"):
                helper.patch_sources()

    def test_source_root_symlink_is_rejected(self):
        with isolated_sources() as (_, source):
            actual = source.with_name("retained-sources")
            source.rename(actual)
            source.symlink_to(actual, target_is_directory=True)
            with self.assertRaisesRegex(RuntimeError, "ancestry must contain real directories"):
                helper.patch_sources()

    def test_nested_source_directory_symlink_is_rejected(self):
        with isolated_sources() as (_, source):
            directory = source / "cli/lib"
            actual = source / "retained-cli-lib"
            directory.rename(actual)
            directory.symlink_to(actual, target_is_directory=True)
            with self.assertRaisesRegex(RuntimeError, "symlink tar8 source component"):
                helper.patch_sources()

    def test_noncanonical_relative_source_paths_are_rejected(self):
        for name in ("", "../manifest.json", "/manifest.json", "cli//lib/utils/tar.js", "cli/./lib/utils/tar.js", "cli\\lib\\utils\\tar.js"):
            with self.subTest(path=name), self.assertRaisesRegex(RuntimeError, "noncanonical"):
                helper._read_checked(ROOT / "vendor/npm-tar8", name, "0" * 64)


if __name__ == "__main__":
    unittest.main()
