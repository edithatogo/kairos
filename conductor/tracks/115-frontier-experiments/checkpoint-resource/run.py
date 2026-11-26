"""Run the frozen Track 115 CPU resource comparison from an idle host."""

import argparse
import ctypes
from dataclasses import dataclass
import fcntl
import hashlib
import json
import os
from pathlib import Path
import platform
import random
import re
import resource
import signal
import statistics
import subprocess
import sys
import tempfile
import time

ROOT = Path(__file__).resolve().parents[4]
TRACK = Path("conductor/tracks/115-frontier-experiments")
BENCH = Path("crates/kairo-ecs-bench")
FIXTURE = BENCH / "tests/held_out_checkpoint_branching.rs"
EXAMPLE = "checkpoint_branching_runner"
FEATURE = "engine-checkpoint"
TOOLCHAIN = "1.99.1"
AGREEMENT_COMMIT = "149d2535586c5966cefed43506f3e3bf6a05cba5"
AGREEMENT_SHA256 = "3d9dcedf9c47e0c5384a392bd2ebc1234675936c22bf3d39c8b11b6c5104b5c4"
FIXTURE_SHA256 = "cf738acdadb6a6d2809c1ba75c272ff4b4d4e8a0a61d9dbf2d2acab43d64913c"
BENCH_SHA256 = "8f0f8953db5347caa1a36c625d55df58c06a1c77952fd9b6c13f263d3875f425"
EXAMPLE_REGISTRATION = (
    b'\n[[example]]\nname = "checkpoint_branching_runner"\n'
    b'path = "examples/checkpoint_branching_runner/main.rs"\n'
    b'required-features = ["engine-checkpoint"]\n'
)
PROTOCOL_SHA256 = "1afed90cf5c17166c01be499b1f53116cacabf68279d5871ec0273726826905f"
LOCK_SHA256 = "95276ae2835468f496b6474cea153af8eb7ccbd681eb692db35d3aeb263658d4"
BRIDGE = (
    b'\n#[cfg(not(test))]\n#[path = "../examples/checkpoint_branching_runner/child.rs"]'
    b"\npub(crate) mod resource_child;\n"
)
PAIRS = 20
SEED = 78121
IDLE_FLOOR = 95.0
TIMEOUT_SECONDS = 60
RSS_LIMIT = 2 * 1024**3
REPLAY = "full-replay"
CHECKPOINT = "checkpoint"
STRATEGIES = (REPLAY, CHECKPOINT)
ROWS = tuple((shape, depth) for depth in (1, 256, 4096) for shape in ("forward", "rollback"))
ENV = dict(os.environ, LC_ALL="C", LANG="C")


class Rejected(ValueError):
    """A comparison prerequisite or receipt failed."""


class BusyHost(Rejected):
    """Host idleness was below the measurement requirement."""


@dataclass(frozen=True)
class ChildExit:
    returncode: int
    stdout: str
    stderr: str
    timed_out: bool = False
    interrupted: bool = False


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def launch(command):
    with subprocess.Popen(
        command, env=ENV, start_new_session=True, stdout=subprocess.PIPE,
        stderr=subprocess.PIPE, encoding="utf-8", errors="surrogateescape",
    ) as child:
        try:
            stdout, stderr = child.communicate(timeout=TIMEOUT_SECONDS)
            return ChildExit(child.returncode, stdout, stderr)
        except (subprocess.TimeoutExpired, KeyboardInterrupt) as error:
            try:
                os.killpg(child.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
            stdout, stderr = child.communicate()
            return ChildExit(
                child.returncode, stdout, stderr,
                timed_out=isinstance(error, subprocess.TimeoutExpired),
                interrupted=isinstance(error, KeyboardInterrupt),
            )


def cpu_ticks(system):
    if system == "Darwin":
        # mach/host_info.h defines HOST_CPU_LOAD_INFO (3) as four natural_t counters.
        lib = ctypes.CDLL(None)
        natural = ctypes.c_uint32
        lib.mach_host_self.restype = natural
        lib.host_statistics.argtypes = [
            natural, ctypes.c_int, ctypes.POINTER(natural), ctypes.POINTER(natural),
        ]
        lib.mach_port_deallocate.argtypes = [natural, natural]
        task = natural.in_dll(lib, "mach_task_self_").value
        port = lib.mach_host_self()
        count = natural(4)
        values = (natural * 4)()
        try:
            result = lib.host_statistics(port, 3, values, ctypes.byref(count))
            if result or count.value != 4:
                raise Rejected("Mach host CPU counters are unavailable")
            return sum(values), values[2]
        finally:
            lib.mach_port_deallocate(task, port)
    if system == "Linux":
        lines = Path("/proc/stat").read_text().splitlines()
        fields = lines[0].split() if lines else []
        if len(fields) < 9 or fields[0] != "cpu":
            raise Rejected("aggregate /proc/stat CPU counters are unavailable")
        values = list(map(int, fields[1:9]))
        return sum(values), values[3]
    raise Rejected(f"unsupported CPU/RSS profile {system}")


def cpu_delta(before, after):
    total, idle = (end - start for start, end in zip(before, after, strict=True))
    if total <= 0 or not 0 <= idle <= total:
        raise Rejected("aggregate CPU counters cannot establish idle time")
    return total, idle


def child_cpu_seconds():
    usage = resource.getrusage(resource.RUSAGE_CHILDREN)
    return usage.ru_utime + usage.ru_stime


def cpu_window(system):
    ticks_per_second = os.sysconf("SC_CLK_TCK")
    if ticks_per_second <= 0:
        raise Rejected("the host CPU tick rate is invalid")
    before = cpu_ticks(system)
    own_before = child_cpu_seconds()

    def finish():
        total, idle = cpu_delta(before, cpu_ticks(system))
        own_seconds = child_cpu_seconds() - own_before
        if own_seconds < 0:
            raise Rejected("child CPU accounting moved backwards")
        own_ticks = min(total - idle, own_seconds * ticks_per_second)
        return {
            "cpu_total_ticks": total,
            "cpu_idle_ticks": idle,
            "child_cpu_seconds": own_seconds,
            "cpu_ticks_per_second": ticks_per_second,
            "idle_during": 100 * (idle + own_ticks) / total,
        }

    return finish


def idle_percent(system):
    if system == "Darwin":
        result = subprocess.run(
            ["/usr/bin/top", "-l", "2", "-s", "1", "-n", "0"],
            env=ENV, check=True, capture_output=True, text=True, timeout=10,
        )
        samples = re.findall(r"^CPU usage: [^\n]* ([0-9.]+)% idle", result.stdout, re.M)
        if len(samples) != 2:
            raise Rejected("macOS top did not return two CPU samples")
        return float(samples[-1])
    before = cpu_ticks(system)
    time.sleep(1)
    total, idle = cpu_delta(before, cpu_ticks(system))
    return 100 * idle / total


def require_idle(probe, record, field):
    value = probe()
    if type(value) not in (int, float) or not 0 <= value <= 100:
        record[field] = None
        raise Rejected("invalid CPU idle percentage")
    record[field] = value
    if value < IDLE_FLOOR:
        raise BusyHost(f"{value:.2f}% idle is below the {IDLE_FLOOR:.0f}% idle floor")


def rss_bytes(stderr, system):
    if system == "Darwin":
        pattern = r"^\s*(\d+)\s+maximum resident set size\s*$"
        multiplier = 1
    elif system == "Linux":
        pattern = r"^\s*Maximum resident set size \(kbytes\):\s*(\d+)\s*$"
        multiplier = 1024
    else:
        raise Rejected(f"unsupported peak RSS profile: {system}")
    values = re.findall(pattern, stderr, re.M)
    if len(values) != 1 or int(values[0]) <= 0:
        raise Rejected("peak RSS receipt must contain one positive value")
    return int(values[0]) * multiplier


CUT_OPERATIONS = {
    "forward": (
        ("capture", "prefix"), ("capture", "control"), ("release", "control"),
        ("release", "prefix"), ("capture", "intervention"), ("release", "intervention"),
    ),
    "rollback": (
        ("capture", "prefix"), ("capture", "between_dispatches"),
        ("capture", "after_cancellation"), ("capture", "after_replacement"),
        ("release", "after_replacement"), ("release", "after_cancellation"),
        ("release", "between_dispatches"), ("release", "prefix"),
    ),
}


def validate_diagnostics(data, row, strategy):
    if not isinstance(data, dict) or type(data.get("live_cuts")) is not int or data["live_cuts"] != 0:
        raise Rejected("checkpoint diagnostic is missing or has unreleased cuts")
    for field in ("capture_ns", "restore_ns"):
        value = data.get(field)
        if type(value) is not int or not 0 <= value <= TIMEOUT_SECONDS * 10**9:
            raise Rejected(f"invalid diagnostic duration {field}")
    expected = CUT_OPERATIONS[row[0]] * 64 if strategy == CHECKPOINT else ()
    cuts = data.get("cuts")
    if not isinstance(cuts, list) or len(cuts) != len(expected):
        raise Rejected("diagnostics do not account for every checkpoint cut")
    fields = ("scheduler_bytes", "world_bytes", "rng_records", "service_records", "draw_records")
    live = {}
    for cut, (action, name) in zip(cuts, expected, strict=True):
        if not isinstance(cut, dict) or (cut.get("action"), cut.get("cut")) != (action, name):
            raise Rejected("checkpoint cut lifetimes differ from the frozen workload")
        footprint = tuple(cut.get(field) for field in fields)
        if any(type(value) is not int or value <= 0 for value in footprint):
            raise Rejected("checkpoint diagnostic is missing retained record counts")
        if action == "capture":
            live[name] = footprint
        elif live.pop(name, None) != footprint:
            raise Rejected("released checkpoint footprint differs from capture")
        if type(cut.get("live_cuts")) is not int or cut["live_cuts"] != len(live):
            raise Rejected("inconsistent checkpoint diagnostic live-cut count")
    if live or (strategy == REPLAY and (data["capture_ns"] or data["restore_ns"])):
        raise Rejected("checkpoint diagnostic does not match the strategy")


def unique_fields(pairs):
    fields = dict(pairs)
    if len(fields) != len(pairs):
        raise Rejected("child receipt contains a duplicate JSON field")
    return fields


def validate_payload(stdout, mode, row, strategy):
    payload = json.loads(stdout, object_pairs_hook=unique_fields)
    shape, depth = row
    expected = {
        "mode": mode, "workload": shape, "depth": depth, "strategy": strategy,
        "root_seed": SEED, "seed_first": 9400, "seed_last": 9463,
        "outcomes": 64 * (2 if shape == "forward" else 5),
    }
    fields = set(expected) | {"digest", "elapsed_ns", "diagnostics"}
    if not isinstance(payload, dict) or set(payload) != fields or any(
        type(payload[key]) is not type(value) or payload[key] != value
        for key, value in expected.items()
    ):
        raise Rejected("child outcome identity does not match the frozen row and seed batch")
    digest = payload.get("digest")
    if not isinstance(digest, str) or not re.fullmatch(r"[0-9a-f]{64}", digest):
        raise Rejected("child digest is missing or invalid")
    elapsed = payload.get("elapsed_ns")
    if mode == "elapsed":
        if type(elapsed) is not int or not 0 < elapsed <= TIMEOUT_SECONDS * 10**9:
            raise Rejected("child elapsed time is missing, invalid or over budget")
    elif elapsed is not None:
        raise Rejected("non-elapsed child returned an elapsed sample")
    diagnostics = payload.get("diagnostics")
    if mode == "diagnostics":
        validate_diagnostics(diagnostics, row, strategy)
    elif diagnostics is not None:
        raise Rejected("sample child returned diagnostic instrumentation")
    return payload


def balanced_orders(seed):
    orders = [STRATEGIES] * (PAIRS // 2) + [STRATEGIES[::-1]] * (PAIRS // 2)
    random.Random(seed).shuffle(orders)
    return orders


def paired_summary(samples):
    full = [sample[REPLAY] for sample in samples]
    checkpoint = [sample[CHECKPOINT] for sample in samples]
    ratios = [cut / replay for replay, cut in zip(full, checkpoint, strict=True)]
    rng = random.Random(SEED)
    medians = sorted(statistics.median(rng.choices(ratios, k=len(ratios))) for _ in range(10_000))

    def percentile(fraction):
        location = fraction * (len(medians) - 1)
        low = int(location)
        return medians[low] + (location - low) * (medians[low + 1] - medians[low])

    return {
        REPLAY: full,
        CHECKPOINT: checkpoint,
        "median_checkpoint_to_full_replay": statistics.median(ratios),
        "interval_95": [percentile(0.025), percentile(0.975)],
    }


class Comparison:
    def __init__(self, binary, system, probe, write, invoke=launch, window=cpu_window):
        self.binary = binary
        self.system = system
        self.probe = probe
        self.write = write
        self.invoke = invoke
        self.window = window

    def child(self, row, phase, index, strategy, expected_digest):
        shape, depth = row
        mode = {"elapsed": "elapsed", "diagnostics": "diagnostics"}.get(phase, "digest")
        option = "-l" if self.system == "Darwin" else "-v"
        command = ["/usr/bin/time", option, str(self.binary), mode, shape, str(depth), strategy]
        receipt = {
            "kind": "child", "row": row, "phase": phase, "pair": index,
            "strategy": strategy, "command": command, "status": "failed",
        }
        try:
            require_idle(self.probe, receipt, "idle_before")
            finish = self.window(self.system)
            result = self.invoke(command)
            receipt.update(
                exit=result.returncode, stdout=result.stdout,
                stderr=result.stderr, timed_out=result.timed_out, interrupted=result.interrupted,
            )
            if result.interrupted:
                raise Rejected("child was interrupted")
            if result.timed_out:
                raise Rejected("child exceeded the 60-second timeout")
            if result.returncode:
                raise Rejected(f"child exited {result.returncode}")
            receipt.update(finish())
            if receipt["cpu_total_ticks"] * (100 - IDLE_FLOOR) < 100:
                raise Rejected("child interval has too few CPU ticks to resolve the idle floor")
            require_idle(lambda: receipt["idle_during"], receipt, "idle_during")
            payload = validate_payload(result.stdout, mode, row, strategy)
            if expected_digest is not None and payload["digest"] != expected_digest:
                raise Rejected("batch digest differs from the verified untimed pair")
            peak = rss_bytes(result.stderr, self.system)
            receipt["peak_rss_bytes"] = peak
            if peak > RSS_LIMIT:
                raise Rejected("child exceeded the 2 GiB peak RSS budget")
            if phase == "elapsed":
                receipt["elapsed_ns"] = payload["elapsed_ns"]
            receipt["digest"] = payload["digest"]
            require_idle(self.probe, receipt, "idle_after")
            receipt["status"] = "valid"
            return receipt
        except (ValueError, OSError, subprocess.SubprocessError) as error:
            receipt["reason"] = str(error)
            raise
        finally:
            self.write(receipt)

    def pair(self, row, phase, index, order, expected_digest=None):
        receipt = {
            "kind": "pair", "row": row, "phase": phase, "pair": index,
            "order": order, "status": "incomplete", "completed": [],
        }
        children = {}
        try:
            for strategy in order:
                child = self.child(row, phase, index, strategy, expected_digest)
                children[strategy] = child
                receipt["completed"].append(strategy)
                expected_digest = child["digest"]
            receipt.update(status="complete", digest=expected_digest)
            return children
        except (ValueError, OSError, subprocess.SubprocessError) as error:
            receipt["reason"] = str(error)
            raise
        finally:
            self.write(receipt)

    def run(self, summaries):
        plan = [
            (endpoint, field, row, balanced_orders(SEED + 2 * index + int(endpoint == "rss")))
            for endpoint, field in (("elapsed", "elapsed_ns"), ("rss", "peak_rss_bytes"))
            for index, row in enumerate(ROWS)
        ]
        self.write({
            "kind": "pair-plan",
            "rows": [{"phase": endpoint, "row": row, "orders": orders} for endpoint, _, row, orders in plan],
        })
        expected = {}
        for row in ROWS:
            warm = self.pair(row, "elapsed-warmup", 0, STRATEGIES)
            expected[row] = warm[REPLAY]["digest"]

        for endpoint, field, row, orders in plan:
            if endpoint == "rss":
                self.pair(row, "rss-warmup", 0, STRATEGIES, expected[row])
            samples = []
            for number, order in enumerate(orders, 1):
                pair = self.pair(row, endpoint, number, order, expected[row])
                samples.append({strategy: result[field] for strategy, result in pair.items()})
            summaries.append({"row": row, "metric": field, **paired_summary(samples)})

        for row in ROWS:
            self.pair(row, "diagnostics", 0, STRATEGIES, expected[row])


def capture(command, cwd=ROOT):
    return subprocess.run(
        command, cwd=cwd, env=ENV, check=True, capture_output=True, text=True, timeout=60,
    ).stdout.strip()


def manifest(agreement_log, system):
    if capture(["git", "status", "--porcelain"]):
        raise Rejected("resource comparison requires a clean committed checkout")
    fixture = (ROOT / FIXTURE).read_bytes()
    frozen = {
        agreement_log: AGREEMENT_SHA256,
        ROOT / TRACK / "branching-protocol.md": PROTOCOL_SHA256,
        ROOT / "Cargo.lock": LOCK_SHA256,
    }
    for path, expected in frozen.items():
        if sha256(path.read_bytes()) != expected:
            raise Rejected(f"frozen input digest differs: {path}")
    if not fixture.endswith(BRIDGE) or sha256(fixture.removesuffix(BRIDGE)) != FIXTURE_SHA256:
        raise Rejected("the executable child does not use the frozen fixture")
    package = (ROOT / BENCH / "Cargo.toml").read_bytes()
    if not package.endswith(EXAMPLE_REGISTRATION) or sha256(package.removesuffix(EXAMPLE_REGISTRATION)) != BENCH_SHA256:
        raise Rejected("the benchmark feature mapping differs from the agreement commit")
    crates = [str(BENCH.parent / f"kairo-ecs-{name}") for name in ("core", "rng", "state", "types", "arrow", "des")]
    build_inputs = ["Cargo.toml", "rust-toolchain.toml", ".cargo", *crates]
    if capture(["git", "diff", "--name-only", AGREEMENT_COMMIT, "HEAD", "--", *build_inputs]):
        raise Rejected("locked fixture dependency sources differ from the agreement commit")
    return {
        "source_commit": capture(["git", "rev-parse", "HEAD"]),
        "agreement_commit": AGREEMENT_COMMIT,
        "worktree": str(ROOT),
        "frozen_sha256": {str(path): digest for path, digest in frozen.items()},
        "fixture_sha256": FIXTURE_SHA256,
        "frozen_bench_manifest_sha256": BENCH_SHA256,
        "system": system,
        "os": platform.mac_ver()[0] if system == "Darwin" else platform.release(),
        "machine": platform.machine(),
        "logical_cpus": os.cpu_count(),
        "python": sys.version,
        "idle_floor_percent": IDLE_FLOOR,
        "timeout_seconds": TIMEOUT_SECONDS,
        "max_peak_rss_bytes": RSS_LIMIT,
        "pairs_per_row_and_endpoint": PAIRS,
        "root_seed": SEED,
        "seed_range": [9400, 9463],
        "rows": ROWS,
    }


def build(output, metadata):
    rustc = capture(["rustup", "which", "--toolchain", TOOLCHAIN, "rustc"])
    rust = capture([rustc, "-Vv"])
    target = re.search(r"^host: (\S+)$", rust, re.M)
    if not target or not rust.startswith(f"rustc {TOOLCHAIN} "):
        raise Rejected("pinned Rust toolchain or its host target is unavailable")
    command = [
        "rustup", "run", TOOLCHAIN, "cargo", "build", "--locked", "--offline",
        "--release", "--target", target[1], "--target-dir", str(output / "target"),
        "-p", "kairo-ecs-bench", "--features", FEATURE, "--example", EXAMPLE,
        "--message-format=json",
    ]
    metadata.update(
        build_command=command, rustc=rust, target=target[1],
        cargo=capture(["rustup", "run", TOOLCHAIN, "cargo", "-V"]),
        features=[FEATURE], profile="release",
        rustflags={key: ENV[key] for key in ("RUSTFLAGS", "CARGO_ENCODED_RUSTFLAGS") if key in ENV},
    )
    with (output / "build.jsonl").open("w") as stdout, (output / "build.stderr").open("w") as stderr:
        result = subprocess.run(
            command, cwd=ROOT, env=dict(ENV, RUSTC=rustc), stdout=stdout, stderr=stderr, timeout=1200,
        )
    metadata["build_exit"] = result.returncode
    if result.returncode:
        raise Rejected("locked release build failed; see build receipts")
    artifacts = [json.loads(line) for line in (output / "build.jsonl").read_text().splitlines()]
    candidates = [
        Path(item["executable"]) for item in artifacts
        if item.get("reason") == "compiler-artifact"
        and item["target"]["name"] == EXAMPLE and "example" in item["target"]["kind"]
        and item.get("executable") and item["profile"]["opt_level"] != "0"
    ]
    if len(candidates) != 1 or not candidates[0].is_file():
        raise Rejected("Cargo did not report one optimized example executable")
    binary = candidates[0]
    metadata.update(binary=str(binary), binary_sha256=sha256(binary.read_bytes()))
    return binary


def run_to_disk(output, agreement_log):
    summary = {"status": "incomplete", "results": []}
    status_path = output / "summary.json"
    status_path.write_text(json.dumps(summary) + "\n")
    system = platform.system()
    with (output / "receipts.jsonl").open("x") as receipts:
        def write(data):
            receipts.write(json.dumps(data) + "\n")
            receipts.flush()

        metadata = {}
        try:
            lock_path = Path(tempfile.gettempdir()) / "kairos-track115-resource.lock"
            with lock_path.open("a") as lock:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
                metadata = manifest(agreement_log, system)
                probe = lambda: idle_percent(system)
                preflight = {"kind": "preflight"}
                try:
                    require_idle(probe, preflight, "idle_before")
                finally:
                    write(preflight)
                binary = build(output, metadata)
                write({"kind": "manifest", **metadata})
                results = []
                Comparison(binary, system, probe, write).run(results)
                if (sha256(binary.read_bytes()) != metadata["binary_sha256"]
                        or capture(["git", "rev-parse", "HEAD"]) != metadata["source_commit"]
                        or capture(["git", "status", "--porcelain"])):
                    raise Rejected("binary or source changed during the comparison")
                summary.update(status="complete", results=results)
        except (ValueError, OSError, subprocess.SubprocessError) as error:
            summary.update(status="blocked" if isinstance(error, BusyHost) else "failed", reason=str(error))
            write({"kind": "failure", **summary})
        finally:
            (output / "manifest.json").write_text(json.dumps(metadata, indent=2) + "\n")
            pending = status_path.with_suffix(".tmp")
            pending.write_text(json.dumps(summary, indent=2) + "\n")
            pending.replace(status_path)
    return summary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--agreement-log", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    args = parser.parse_args()
    if sys.version_info[:3] != (3, 15, 2) or Path(sys.prefix).resolve() != (ROOT / ".venv").resolve():
        parser.error("run with the repo-local Python 3.15.2 interpreter")
    output = args.output_dir.resolve()
    output.mkdir()
    summary = run_to_disk(output, args.agreement_log.resolve())
    print(f"{summary['status']} — {output / 'summary.json'}")
    return 0 if summary["status"] == "complete" else 1


if __name__ == "__main__":
    sys.exit(main())
