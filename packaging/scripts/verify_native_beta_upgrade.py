"""Exercise cold upgrade and rollback of two verified native-core-v1 bundles."""

from __future__ import annotations

import argparse
import json
import os
import platform
import sys
import venv
from pathlib import Path

from qualify_native_beta import output, receipt, require, run, sha256, unpack


PROBE = """
import importlib.metadata
import json
import sys
from pathlib import Path

import kairo_ecs

library = Path(sys.argv[1])
assert Path(kairo_ecs.__file__).resolve().is_relative_to(Path(sys.prefix).resolve())
assert importlib.metadata.version("kairo-ecs") == sys.argv[2]
assert kairo_ecs.__version__ == kairo_ecs.self_check()["version"] == sys.argv[2]
with kairo_ecs.NativeEngine(str(library)) as engine:
    assert Path(engine.library_path).resolve() == library
    engine.schedule_at(9, kind=1)
    withdrawn = engine.schedule_at(3, kind=2)
    engine.schedule_at(6, priority=-1, kind=3)
    assert engine.cancel(withdrawn) and not engine.cancel(withdrawn)
    trace = []
    while engine.step():
        trace.append(engine.current_time_ticks)
    stats = engine.stats()
    assert trace == [6, 9]
    assert (stats["dispatched_events"], stats["cancelled_events"], stats["pending_events"]) == (2, 1, 0)
print(json.dumps({"version": sys.argv[2], "trace": trace, "stats": stats}))
"""


def verify_digest(path: Path, digest: str) -> None:
    require(path.is_file() and sha256(path) == digest, f"Artifact digest mismatch: {path.name}")


def stage(bundle: Path, destination: Path, env: dict) -> dict:
    installed = bundle / "installed-native-receipt.json"
    details = json.loads(installed.read_text(encoding="utf-8"))
    require(
        details["status"] == "pass" and details["profile"] == "native-core-v1" and details["c_abi"] == 1,
        "Expected a passed native-core-v1 installation receipt",
    )
    require(details["python"] == platform.python_version(), "CPython version differs from the bundle")
    digests = details["artifacts_sha256"]
    for name, digest in digests.items():
        require(Path(name).name == name, "Artifact path must be a file name")
        verify_digest(bundle / name, digest)
    (wheel,) = (bundle / name for name in digests if name.endswith(".whl"))
    (archive,) = (bundle / name for name in digests if name.startswith("kairos-c-abi"))
    destination.mkdir()
    unpack(archive, destination / "abi")
    (library,) = (destination / "abi/lib").iterdir()
    verify_digest(library, details["library_sha256"])
    venv.EnvBuilder(with_pip=True).create(destination / "python")
    run(
        destination / "python/bin/python", "-Im", "pip", "install",
        "--no-index", "--no-deps", "--disable-pip-version-check", wheel, cwd=destination, env=env,
    )
    return {
        "source_commit": details["source_commit"],
        "target": details["target"],
        "install_receipt_sha256": sha256(installed),
        "library": str(library),
        "library_sha256": details["library_sha256"],
        "wheel_sha256": digests[wheel.name],
        "version": wheel.name.split("-")[1],
    }


def check(directory: Path, profile: dict, env: dict) -> dict:
    library = directory / "abi/lib" / Path(profile["library"]).name
    require(library == Path(profile["library"]), "Active wheel and ABI library come from different installations")
    verify_digest(library, profile["library_sha256"])
    return json.loads(output(
        directory / "python/bin/python", "-Ic", PROBE, library, profile["version"], cwd=directory, env=env,
    ))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--baseline", type=Path, required=True)
    parser.add_argument("--candidate", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    require(sys.implementation.name == "cpython" and platform.python_version() == "3.15.2", "Use CPython 3.15.2")
    work = args.output.resolve()
    work.mkdir()
    active = work / "active"
    next_active = work / "next-active"
    before, after = work / "baseline", work / "candidate"
    env = {key: value for key, value in os.environ.items() if key != "KAIRO_ECS_FFI_LIBRARY"}
    env["PIP_CONFIG_FILE"] = os.devnull

    baseline = stage(args.baseline.resolve(), before, env)
    active.symlink_to(before.name, target_is_directory=True)
    initial = check(active.resolve(), baseline, env)

    candidate_bundle = args.candidate.resolve()
    interrupted = work / "interrupted-bundle"
    interrupted.mkdir()
    (archive,) = candidate_bundle.glob("kairos-c-abi*.tar.gz")
    for artifact in candidate_bundle.iterdir():
        staged = interrupted / artifact.name
        if artifact == archive:
            staged.write_bytes(artifact.read_bytes()[:32])
        else:
            staged.symlink_to(artifact)
    try:
        stage(interrupted, after, env)
    except SystemExit as error:
        require(str(error) == f"Artifact digest mismatch: {archive.name}", str(error))
    else:
        raise SystemExit("A truncated staging artifact passed admission")
    require(active.resolve() == before and not after.exists(), "Staging changed an installation")
    require(check(active.resolve(), baseline, env) == initial, "Baseline failed after interrupted staging")

    candidate = stage(candidate_bundle, after, env)
    require(baseline["target"] == candidate["target"], "Bundle targets differ")
    require(baseline["version"] != candidate["version"], "Expected two distribution versions")
    candidate_probe = check(after, candidate, env)
    next_active.symlink_to(after.name, target_is_directory=True)
    next_active.replace(active)
    upgraded = check(active.resolve(), candidate, env)
    require(upgraded == candidate_probe, "Candidate changed after activation")
    require(initial["trace"] == upgraded["trace"] and initial["stats"] == upgraded["stats"], "Upgrade changed replay")

    next_active.symlink_to(before.name, target_is_directory=True)
    next_active.replace(active)
    rolled_back = check(active.resolve(), baseline, env)
    require(rolled_back == initial, "Rollback changed the baseline")
    receipt(work / "upgrade-receipt.json", {
        "status": "pass",
        "python": platform.python_version(),
        "platform": platform.platform(),
        "probe_sha256": sha256(Path(__file__)),
        "baseline": baseline,
        "candidate": candidate,
        "interrupted_staging": "truncated ABI archive rejected before installation; baseline remained active and replayed",
        "initial": initial,
        "upgraded": upgraded,
        "rolled_back": rolled_back,
    })
    print(work / "upgrade-receipt.json")


if __name__ == "__main__":
    main()
