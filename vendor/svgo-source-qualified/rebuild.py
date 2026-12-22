#!/usr/bin/env python3
"""Rebuild the private SVGO archive from pinned upstream source; never publish."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import signal
import subprocess
import sys
import time


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--work-dir", type=Path, required=True,
                        help="A new or empty scratch directory, never a production checkout.")
    parser.add_argument("--node", type=Path, required=True)
    parser.add_argument("--npm-cli", type=Path, required=True,
                        help="The npm 11.20.0 CLI distributed with the qualified Node 26.13.1 runtime.")
    args = parser.parse_args()
    kit = Path(__file__).resolve().parent
    pins = json.loads((kit / "provenance.json").read_text())
    for name, expected in pins["build_inputs_sha256"].items():
        if sha256(kit / name) != expected:
            raise RuntimeError("Build input changed: " + name)
    work = args.work_dir.resolve()
    if work.exists() and any(work.iterdir()):
        raise RuntimeError("Work directory must be empty")
    work.mkdir(parents=True, exist_ok=True)
    (work / "build-inputs.json").write_text(json.dumps(pins, indent=2) + "\n")
    source = work / "source"
    source.mkdir()
    build_tools = work / "tools"
    build_tools.mkdir()
    output = work / "output"
    output.mkdir()
    env = os.environ.copy()
    env["PATH"] = str(args.node.resolve().parent) + os.pathsep + str(build_tools / "node_modules/.bin") + os.pathsep + env["PATH"]
    for key in list(env):
        if key.lower() == "npm_config_http_proxy":
            env.pop(key)  # Unsupported npm key; normal proxy/CA settings remain intact.
    receipts = []

    def run(label, command, cwd):
        timeout = 600 if label in {"source-fetch", "build-tools-install", "source-dependencies"} else 300
        started = time.monotonic()
        failure = None
        exit_code = None
        with (work / (label + ".stdout")).open("w") as stdout, (work / (label + ".stderr")).open("w") as stderr:
            try:
                process = subprocess.Popen([str(x) for x in command], cwd=cwd, env=env,
                                           stdout=stdout, stderr=stderr, start_new_session=os.name == "posix")
                try:
                    exit_code = process.wait(timeout=timeout)
                except subprocess.TimeoutExpired:
                    failure = "timeout"
                    if os.name == "posix":
                        os.killpg(process.pid, signal.SIGTERM)
                    else:
                        process.terminate()
                    try:
                        exit_code = process.wait(timeout=5)
                    except subprocess.TimeoutExpired:
                        if os.name == "posix":
                            os.killpg(process.pid, signal.SIGKILL)
                        else:
                            process.kill()
                        exit_code = process.wait(timeout=5)
            except (OSError, subprocess.TimeoutExpired) as error:
                failure = f"{failure or 'launch_or_execution_error'}: {type(error).__name__}: {error}"
        receipts.append({"label": label, "command": [str(x) for x in command],
                         "exit_code": exit_code, "failure": failure, "timeout_seconds": timeout,
                         "elapsed_seconds": time.monotonic() - started,
                         "stdout_sha256": sha256(work / (label + ".stdout")),
                         "stderr_sha256": sha256(work / (label + ".stderr"))})
        (work / "receipts.json").write_text(json.dumps(receipts, indent=2) + "\n")
        if failure is not None or exit_code != 0:
            raise RuntimeError(label + " failed; inspect the retained command logs")
        return (work / (label + ".stdout")).read_text().strip()

    if run("node-version", [args.node, "--version"], work) != "v26.13.1":
        raise RuntimeError("Reproducible build requires Node 26.13.1")
    npm = [args.node, args.npm_cli]
    if run("npm-version", npm + ["--version"], work) != "11.20.0":
        raise RuntimeError("Reproducible pack requires npm 11.20.0")
    run("git-init", ["git", "init", "--quiet"], source)
    run("git-origin", ["git", "remote", "add", "origin", "https://github.com/svg/svgo.git"], source)
    run("source-fetch", ["git", "fetch", "--depth", "1", "origin", pins["upstream_commit"]], source)
    run("source-checkout", ["git", "checkout", "--detach", pins["upstream_commit"]], source)
    if run("source-identity", ["git", "rev-parse", "HEAD"], source) != pins["upstream_commit"]:
        raise RuntimeError("Upstream source identity mismatch")
    run("apply-source-patch", ["git", "apply", kit / "source-qualified.patch"], source)
    shutil.copyfile(kit / "build-tools.package.json", build_tools / "package.json")
    shutil.copyfile(kit / "build-tools.package-lock.json", build_tools / "package-lock.json")
    run("build-tools-install", npm + ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], build_tools)
    pnpm = [args.node, build_tools / "node_modules/pnpm/bin/pnpm.cjs"]
    if run("pnpm-version", pnpm + ["--version"], source) != "10.34.5":
        raise RuntimeError("Unexpected pnpm")
    run("source-dependencies", pnpm + ["install", "--frozen-lockfile", "--ignore-scripts"], source)
    audit = json.loads(run("bundle-source-audit", pnpm + ["audit", "--prod", "--json"], source))
    counts = audit.get("metadata", {}).get("vulnerabilities", {})
    if (audit.get("advisories") != {} or audit.get("muted") != []
            or set(counts) != {"info", "low", "moderate", "high", "critical"}
            or any(type(count) is not int or count != 0 for count in counts.values())
            or (work / "bundle-source-audit.stderr").read_bytes()):
        raise RuntimeError("Bundle source dependency audit is not clean")
    run("source-build", pnpm + ["run", "build"], source)
    run("package-provenance", [sys.executable, kit / "finish_package.py", source], source)
    run("pack", npm + ["pack", "--ignore-scripts", "--json", "--pack-destination", output], source)
    archive = output / pins["archive_filename"]
    if sha256(archive) != pins["archive_sha256"]:
        raise RuntimeError("Rebuilt archive differs from the qualified artifact")
    print(json.dumps({"status": "reproduced", "archive": str(archive),
                      "sha256": sha256(archive), "receipts": str(work / "receipts.json")}, indent=2))


if __name__ == "__main__":
    main()
