"""Real Git checks for retained PR history, pins and unchanged ledger identities."""

from copy import deepcopy
import importlib.util
import json
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    "retained_history", ROOT / "scripts/validation/validate_conductor_retained_history.py"
)
HISTORY = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(HISTORY)


class RetainedHistoryTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.directory = Path(self.temp.name)
        self.remote = self.directory / "origin.git"
        self.work = self.directory / "work"
        self.root = self.directory / "checkout"
        self.run_git(self.directory, "init", "--bare", str(self.remote))
        self.run_git(self.directory, "init", str(self.work))
        self.run_git(self.work, "remote", "add", "origin", str(self.remote))
        self.first = self.commit("first")
        self.head = self.commit("second")
        self.run_git(self.work, "push", "origin", "HEAD:refs/pull/29/head")
        self.run_git(self.work, "push", "origin", f"{self.first}:refs/pull/193/head")
        self.run_git(self.directory, "init", str(self.root))
        self.run_git(self.root, "remote", "add", "origin", str(self.remote))
        (self.root / "conductor").mkdir()
        self.mapping = {"schema_version": 1, "sources": [
            self.source(29, "origin/codex/deleted-one", self.head,
                        [("32", self.first), ("33", self.head)]),
            self.source(193, "origin/codex/deleted-two", self.first,
                        [("47", self.first)]),
        ]}
        self.write_mapping()
        self.write_ledger()

    def run_git(self, cwd, *args):
        result = subprocess.run(
            ["git", "-c", "user.name=History Test", "-c",
             "user.email=history-test@example.invalid", "-c", "commit.gpgsign=false", *args],
            cwd=cwd, text=True, capture_output=True, check=False,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        return result.stdout.strip()

    def commit(self, text):
        (self.work / "source.txt").write_text(text, encoding="utf-8")
        self.run_git(self.work, "add", "source.txt")
        self.run_git(self.work, "commit", "-m", text)
        return self.run_git(self.work, "rev-parse", "HEAD")

    @staticmethod
    def source(number, original, head, entries):
        return {"pull_request": number, "original_ref": original,
                "remote_ref": f"refs/pull/{number}/head",
                "local_ref": f"refs/remotes/origin/conductor-history/pr-{number}",
                "expected_head_sha": head,
                "ledger_entries": [{"track_id": track, "commit_sha": sha}
                                   for track, sha in entries]}

    def write_mapping(self):
        (self.root / "conductor/retained-history.json").write_text(
            json.dumps(self.mapping), encoding="utf-8"
        )

    def write_ledger(self):
        records = ["schema_version: 1\nentries:\n"]
        for source in self.mapping["sources"]:
            for entry in source["ledger_entries"]:
                records.append(
                    f'  - track_id: "{entry["track_id"]}"\n'
                    f'    state: closed\n'
                    f'    commit_sha: "{entry["commit_sha"]}"\n'
                    f'    pushed_ref: "{source["original_ref"]}"\n'
                )
        (self.root / "conductor/phase-closeout.yaml").write_text(
            "".join(records), encoding="utf-8"
        )

    def test_fetch_verifies_every_original_and_preserves_ledger_and_deleted_names(self):
        ledger = self.root / "conductor/phase-closeout.yaml"
        original = ledger.read_bytes()
        proofs = HISTORY.validate_history(self.root, fetch=True)
        self.assertEqual({p["track_id"] for p in proofs}, {"32", "33", "47"})
        self.assertEqual(ledger.read_bytes(), original)
        for source in self.mapping["sources"]:
            self.assertIsNone(HISTORY.reference_sha(self.root, source["original_ref"]))
            self.assertEqual(HISTORY.reference_sha(self.root, source["local_ref"]),
                             source["expected_head_sha"])
        self.assertEqual(HISTORY.validate_history(self.root), proofs)

    def test_missing_history_fails_without_implicit_fetch(self):
        with self.assertRaisesRegex(ValueError, "acquire.*--fetch"):
            HISTORY.validate_history(self.root)
        self.assertIsNone(HISTORY.reference_sha(self.root, "FETCH_HEAD"))

    def test_changed_remote_head_rejects_before_creating_proof_ref(self):
        self.commit("moved retained head")
        self.run_git(self.work, "push", "origin", "HEAD:refs/pull/29/head")
        with self.assertRaisesRegex(ValueError, "expected.*observed"):
            HISTORY.validate_history(self.root, fetch=True)
        self.assertIsNone(HISTORY.reference_sha(self.root, self.mapping["sources"][0]["local_ref"]))

    def test_changed_local_head_is_not_overwritten(self):
        HISTORY.validate_history(self.root, fetch=True)
        local = self.mapping["sources"][0]["local_ref"]
        self.run_git(self.root, "update-ref", local, self.first)
        with self.assertRaisesRegex(ValueError, "local ref.*differs"):
            HISTORY.validate_history(self.root, fetch=True)
        self.assertEqual(HISTORY.reference_sha(self.root, local), self.first)

    def test_original_ledger_identity_drift_rejects(self):
        ledger = self.root / "conductor/phase-closeout.yaml"
        ledger.write_text(ledger.read_text().replace(self.first, "0" * 40), encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "original ledger identity"):
            HISTORY.validate_history(self.root, fetch=True)

    def test_available_commit_outside_retained_ancestry_rejects(self):
        later = self.commit("outside pinned history")
        self.run_git(self.root, "fetch", str(self.work), later)
        self.mapping["sources"][0]["ledger_entries"][0]["commit_sha"] = later
        self.write_mapping()
        self.write_ledger()
        with self.assertRaisesRegex(ValueError, "merge-base.*failed"):
            HISTORY.validate_history(self.root, fetch=True)

    def test_duplicate_track_mapping_rejects(self):
        entries = self.mapping["sources"][0]["ledger_entries"]
        entries.append(deepcopy(entries[0]))
        self.write_mapping()
        with self.assertRaisesRegex(ValueError, "duplicate retained ledger identity"):
            HISTORY.validate_history(self.root, fetch=True)

    def test_unpinned_ref_mapping_rejects(self):
        self.mapping["sources"][0]["remote_ref"] = "refs/heads/main"
        self.write_mapping()
        with self.assertRaisesRegex(ValueError, "invalid retained-history ref"):
            HISTORY.validate_history(self.root, fetch=True)

    def test_missing_remote_history_rejects(self):
        self.run_git(self.remote, "update-ref", "-d", "refs/pull/29/head")
        with self.assertRaisesRegex(ValueError, "git fetch.*failed"):
            HISTORY.validate_history(self.root, fetch=True)

    def test_multiline_legacy_sha_keeps_its_original_identity(self):
        ledger = self.root / "conductor/phase-closeout.yaml"
        ledger.write_text(ledger.read_text().replace(
            f'commit_sha: "{self.first}"', f'commit_sha: "\n{self.first}\n"'
        ), encoding="utf-8")
        self.assertEqual(len(HISTORY.validate_history(self.root, fetch=True)), 3)


if __name__ == "__main__":
    unittest.main()
