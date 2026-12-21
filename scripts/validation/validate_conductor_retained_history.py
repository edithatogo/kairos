#!/usr/bin/env python3
"""Verify original ledger commits against pinned, retained GitHub PR heads.

Fetching is explicit. Deleted branch names are never recreated, and neither
ledger commit identities nor the original pushed refs are rewritten.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
SHA = re.compile(r"[0-9a-f]{40}\Z")


def git(root: Path, *args: str) -> str:
    result = subprocess.run(
        ["git", *args], cwd=root, text=True, capture_output=True, check=False
    )
    if result.returncode:
        raise ValueError(f"git {' '.join(args)} failed: {result.stderr.strip()}")
    return result.stdout.strip()


def reference_sha(root: Path, reference: str) -> str | None:
    result = subprocess.run(
        ["git", "rev-parse", "--verify", "--quiet", f"{reference}^{{commit}}"],
        cwd=root, text=True, capture_output=True, check=False,
    )
    return result.stdout.strip() if result.returncode == 0 else None


def ledger_records(root: Path) -> dict[str, dict[str, str]]:
    text = (root / "conductor/phase-closeout.yaml").read_text(encoding="utf-8")
    records: dict[str, dict[str, str]] = {}
    pattern = r'(?ms)^\s*-\s*track_id:\s*"([^"\n]+)"\s*$.*?(?=^\s*-\s*track_id:\s*"[^"\n]+"\s*$|\Z)'
    for match in re.finditer(pattern, text):
        track = match.group(1)
        if track in records:
            raise ValueError(f"duplicate ledger track: {track}")
        fields = {}
        for name in ("commit_sha", "pushed_ref"):
            value = re.search(r'(?m)^\s*' + name + r':\s*"([^\"]+)"[ \t]*$', match.group())
            fields[name] = value.group(1).strip() if value else ""
        records[track] = fields
    return records


def validate_history(root: Path, *, fetch: bool = False) -> list[dict[str, str]]:
    mapping = json.loads((root / "conductor/retained-history.json").read_text(encoding="utf-8"))
    if mapping.get("schema_version") != 1 or not isinstance(mapping.get("sources"), list):
        raise ValueError("invalid retained-history mapping")
    if not mapping["sources"]:
        raise ValueError("retained-history mapping is empty")
    ledger = ledger_records(root)
    seen_tracks: set[str] = set()
    seen_refs: set[str] = set()
    sources = []
    for source in mapping["sources"]:
        number = source.get("pull_request")
        if type(number) is not int or number <= 0:
            raise ValueError("invalid retained pull request number")
        original = source.get("original_ref", "")
        remote = f"refs/pull/{number}/head"
        local = f"refs/remotes/origin/conductor-history/pr-{number}"
        expected = source.get("expected_head_sha", "")
        if (not re.fullmatch(r"origin/[A-Za-z0-9_/-]+", original)
                or source.get("remote_ref") != remote
                or source.get("local_ref") != local
                or not SHA.fullmatch(expected)):
            raise ValueError("invalid retained-history ref or head pin")
        if original in seen_refs or local in seen_refs:
            raise ValueError("duplicate retained-history ref mapping")
        seen_refs.update((original, local))
        entries = source.get("ledger_entries")
        if not isinstance(entries, list) or not entries:
            raise ValueError("retained-history source has no ledger entries")
        for entry in entries:
            track, commit = entry.get("track_id"), entry.get("commit_sha", "")
            if not isinstance(track, str) or not SHA.fullmatch(commit) or track in seen_tracks:
                raise ValueError("invalid or duplicate retained ledger identity")
            seen_tracks.add(track)
            if ledger.get(track) != {"commit_sha": commit, "pushed_ref": original}:
                raise ValueError(f"track {track} no longer matches its original ledger identity")
        sources.append((source, remote, local, expected))

    proofs = []
    for source, remote, local, expected in sources:
        existing = reference_sha(root, local)
        if existing is not None and existing != expected:
            raise ValueError(f"retained local ref {local} differs from its pinned head")
        if fetch:
            git(root, "fetch", "--no-tags", "origin", remote)
            observed = reference_sha(root, "FETCH_HEAD")
        else:
            observed = existing
        if observed != expected:
            raise ValueError(
                f"retained ref {remote} expected {expected}, observed {observed}; "
                "acquire the pinned history with --fetch"
            )
        for entry in source["ledger_entries"]:
            commit = entry["commit_sha"]
            if reference_sha(root, commit) != commit:
                raise ValueError(f"original ledger commit is unavailable: {commit}")
            git(root, "merge-base", "--is-ancestor", commit, expected)
            proofs.append({
                "track_id": entry["track_id"],
                "commit_sha": commit,
                "original_ref": source["original_ref"],
                "proof_ref": local,
                "retained_remote_ref": remote,
                "expected_head_sha": expected,
            })
        if fetch:
            # Create only the dedicated proof ref after its head and every original
            # ledger ancestor pass. A concurrent local change rejects this lease.
            git(root, "update-ref", local, expected, existing or "0" * 40)
    return proofs


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fetch", action="store_true", help="Acquire the pinned retained PR heads")
    parser.add_argument("--json", action="store_true", help="Print verified proof records for the closeout validator")
    args = parser.parse_args()
    try:
        proofs = validate_history(ROOT, fetch=args.fetch)
    except (OSError, ValueError, TypeError, KeyError) as exc:
        print(f"Conductor retained-history validation failed: {exc}", file=sys.stderr)
        return 1
    if args.json:
        print(json.dumps(proofs))
    else:
        print(f"Conductor retained history: {len(proofs)} original ledger commits verified")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
