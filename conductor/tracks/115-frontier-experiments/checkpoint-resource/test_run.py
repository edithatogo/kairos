import json
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

import run as runner


DIGEST = "7" * 64
ROW = ("forward", 1)
RSS = "   1048576  maximum resident set size\n"


def fake_payload(command):
    mode, shape, depth, strategy = command[-4:]
    diagnostics = None
    if mode == "diagnostics":
        layout = dict(scheduler_bytes=20, world_bytes=30, rng_records=2, service_records=2, draw_records=2)
        forward = (
            ("capture", "prefix", 1), ("capture", "control", 2), ("release", "control", 1),
            ("release", "prefix", 0), ("capture", "intervention", 1), ("release", "intervention", 0),
        )
        rollback = (
            ("capture", "prefix", 1), ("capture", "between_dispatches", 2),
            ("capture", "after_cancellation", 3), ("capture", "after_replacement", 4),
            ("release", "after_replacement", 3), ("release", "after_cancellation", 2),
            ("release", "between_dispatches", 1), ("release", "prefix", 0),
        )
        operations = (forward if shape == "forward" else rollback) * 64 if strategy == runner.CHECKPOINT else ()
        diagnostics = {
            "live_cuts": 0, "capture_ns": len(operations), "restore_ns": len(operations),
            "cuts": [dict(layout, action=action, cut=name, live_cuts=live) for action, name, live in operations],
        }
    return {
        "mode": mode, "workload": shape, "depth": int(depth), "strategy": strategy,
        "root_seed": 78121, "seed_first": 9400, "seed_last": 9463,
        "outcomes": 128 if shape == "forward" else 320, "digest": DIGEST,
        "elapsed_ns": 100 if mode == "elapsed" else None, "diagnostics": diagnostics,
    }


def ok(command, **changes):
    return runner.ChildExit(0, json.dumps(dict(fake_payload(command), **changes)), RSS)


class RunnerTests(unittest.TestCase):
    def setUp(self):
        self.entries = []
        self.commands = []

    def comparison(
        self, probe=lambda: 98.0, response=ok,
        window=lambda _: lambda: {"idle_during": 98.0, "cpu_total_ticks": 1000},
    ):
        def invoke(command):
            self.commands.append(command)
            return response(command)

        return runner.Comparison(Path("/fake/child"), "Darwin", probe, self.entries.append, invoke, window)

    def test_orders_are_balanced_and_reproducible(self):
        orders = runner.balanced_orders(78121)
        self.assertEqual(orders, runner.balanced_orders(78121))
        self.assertEqual(20, len(orders))
        self.assertEqual(10, orders.count(runner.STRATEGIES))
        self.assertEqual(10, orders.count(runner.STRATEGIES[::-1]))

    def test_complete_fake_run_keeps_endpoints_and_children_separate(self):
        results = []
        self.comparison().run(results)
        self.assertEqual(12, len(results))
        self.assertEqual("pair-plan", self.entries[0]["kind"])
        for result in results:
            self.assertEqual(20, len(result[runner.REPLAY]))
            self.assertEqual(20, len(result[runner.CHECKPOINT]))
            self.assertEqual([1.0, 1.0], result["interval_95"])
        for command in self.commands[:12]:
            self.assertEqual(["/usr/bin/time", "-l", "/fake/child", "digest"], command[:4])
        pairs = [entry for entry in self.entries if entry["kind"] == "pair"]
        for row in runner.ROWS:
            cases = [entry for entry in pairs if entry["row"] == row]
            self.assertEqual(1, sum(entry["phase"] == "elapsed-warmup" for entry in cases))
            self.assertEqual(1, sum(entry["phase"] == "rss-warmup" for entry in cases))
            self.assertEqual(1, sum(entry["phase"] == "diagnostics" for entry in cases))
            for endpoint in ("elapsed", "rss"):
                measured = [entry for entry in cases if entry["phase"] == endpoint]
                self.assertEqual(list(range(1, 21)), [entry["pair"] for entry in measured])
                self.assertEqual(10, sum(entry["order"] == runner.STRATEGIES for entry in measured))
                self.assertTrue(all(entry["status"] == "complete" for entry in measured))
        for entry in (x for x in self.entries if x["kind"] == "child"):
            mode = entry["command"][-4]
            if entry["phase"] == "elapsed":
                self.assertEqual("elapsed", mode)
                self.assertEqual(100, entry["elapsed_ns"])
            elif entry["phase"] == "rss":
                self.assertEqual("digest", mode)
                self.assertNotIn("elapsed_ns", entry)
            else:
                self.assertIn(mode, ("digest", "diagnostics"))
                self.assertNotIn("elapsed_ns", entry)
            self.assertEqual(1048576, entry["peak_rss_bytes"])

    def test_paired_bootstrap_uses_checkpoint_to_replay_ratios(self):
        samples = [{runner.REPLAY: 300, runner.CHECKPOINT: 100}] * 20
        summary = runner.paired_summary(samples)
        self.assertEqual(1 / 3, summary["median_checkpoint_to_full_replay"])
        self.assertEqual([1 / 3, 1 / 3], summary["interval_95"])

    def test_all_warmup_digests_must_agree_before_any_resources(self):
        def response(command):
            if command[-3:] == ["rollback", "4096", runner.CHECKPOINT]:
                return ok(command, digest="8" * 64)
            return ok(command)

        summaries = []
        with self.assertRaisesRegex(runner.Rejected, "batch digest differs"):
            self.comparison(response=response).run(summaries)
        self.assertEqual(12, len(self.commands))
        self.assertTrue(all(command[-4] == "digest" for command in self.commands))
        self.assertEqual({"elapsed-warmup"}, {entry["phase"] for entry in self.entries[1:]})
        self.assertEqual([], summaries)
        self.assertEqual("incomplete", self.entries[-1]["status"])

    def test_sample_drift_records_an_incomplete_pair(self):
        def response(command):
            return ok(command, digest="8" * 64) if command[-1] == runner.CHECKPOINT else ok(command)

        with self.assertRaisesRegex(runner.Rejected, "batch digest differs"):
            self.comparison(response=response).pair(ROW, "elapsed", 1, runner.STRATEGIES, DIGEST)
        self.assertEqual(["full-replay"], self.entries[-1]["completed"])
        self.assertEqual("incomplete", self.entries[-1]["status"])
        self.assertIn("8" * 64, self.entries[-2]["stdout"])

    def test_busy_host_blocks_launch(self):
        with self.assertRaises(runner.BusyHost):
            self.comparison(probe=lambda: 0.0).child(ROW, "elapsed", 1, runner.REPLAY, DIGEST)
        self.assertEqual([], self.commands)
        self.assertEqual(0.0, self.entries[0]["idle_before"])
        self.assertEqual("failed", self.entries[0]["status"])

    def test_cpu_contention_after_launch_invalidates_the_sample(self):
        samples = iter((99.0, 10.0))
        with self.assertRaises(runner.BusyHost):
            self.comparison(probe=lambda: next(samples)).child(ROW, "rss", 1, runner.REPLAY, DIGEST)
        self.assertEqual(1, len(self.commands))
        self.assertEqual(10.0, self.entries[0]["idle_after"])
        self.assertEqual("failed", self.entries[0]["status"])

    def test_missing_idle_evidence_cannot_be_used(self):
        with self.assertRaisesRegex(runner.Rejected, "invalid CPU idle"):
            self.comparison(probe=lambda: float("nan")).child(ROW, "rss", 1, runner.REPLAY, DIGEST)
        self.assertEqual([], self.commands)

    def test_native_rss_formats_and_unknown_values(self):
        self.assertEqual(1048576, runner.rss_bytes(RSS, "Darwin"))
        self.assertEqual(1024 * 37, runner.rss_bytes("\tMaximum resident set size (kbytes): 37\n", "Linux"))
        for bogus in ("", RSS + RSS, "0 maximum resident set size\n"):
            with self.subTest(bogus=bogus), self.assertRaises(runner.Rejected):
                runner.rss_bytes(bogus, "Darwin")

    def test_child_exit_timeout_and_parse_errors_retain_raw_output(self):
        cases = [
            (runner.ChildExit(3, "partial", "failure"), "exited 3"),
            (runner.ChildExit(-9, "partial", "timeout", timed_out=True), "60-second timeout"),
            (runner.ChildExit(-9, "partial", "signal", interrupted=True), "interrupted"),
            (runner.ChildExit(0, "not JSON", RSS), "Expecting value"),
        ]
        for result, reason in cases:
            with self.subTest(reason=reason), self.assertRaisesRegex(ValueError, reason):
                self.comparison(response=lambda _: result).child(ROW, "elapsed", 1, runner.REPLAY, DIGEST)
            self.assertEqual(result.stdout, self.entries[-1]["stdout"])
            self.assertEqual(result.stderr, self.entries[-1]["stderr"])
            self.assertEqual("failed", self.entries[-1]["status"])

    def test_missing_or_over_budget_metrics_cannot_pass(self):
        for value in (None, True, 0, 60 * 10**9 + 1):
            with self.subTest(value=value), self.assertRaisesRegex(runner.Rejected, "elapsed time"):
                self.comparison(response=lambda command: ok(command, elapsed_ns=value)).child(
                    ROW, "elapsed", 1, runner.REPLAY, DIGEST,
                )

        def excess(command):
            return runner.ChildExit(0, ok(command).stdout, f"{runner.RSS_LIMIT + 1} maximum resident set size\n")

        with self.assertRaisesRegex(runner.Rejected, "2 GiB"):
            self.comparison(response=excess).child(ROW, "rss", 1, runner.REPLAY, DIGEST)
        self.assertEqual(runner.RSS_LIMIT + 1, self.entries[-1]["peak_rss_bytes"])
        with self.assertRaisesRegex(runner.Rejected, "2 GiB"):
            self.comparison(response=excess).child(ROW, "elapsed-warmup", 0, runner.REPLAY, None)

    def test_wrong_seed_and_missing_diagnostics_cannot_pass(self):
        with self.assertRaisesRegex(runner.Rejected, "identity"):
            self.comparison(response=lambda command: ok(command, seed_first=9200)).child(
                ROW, "rss", 1, runner.REPLAY, DIGEST,
            )
        with self.assertRaisesRegex(runner.Rejected, "diagnostic"):
            self.comparison(response=lambda command: ok(command, diagnostics=None)).child(
                ROW, "diagnostics", 0, runner.CHECKPOINT, DIGEST,
            )

    def test_timeout_terminates_only_the_launched_child_group(self):
        with (
            patch.object(runner.subprocess, "Popen") as popen,
            patch.object(runner.os, "killpg") as killpg,
        ):
            process = popen.return_value.__enter__.return_value
            process.pid = 2468
            process.returncode = -9
            process.communicate.side_effect = [
                runner.subprocess.TimeoutExpired("fake", 60),
                ("partial", "timeout"),
            ]
            result = runner.launch(["fake"])
        self.assertTrue(popen.call_args.kwargs["start_new_session"])
        killpg.assert_called_once_with(2468, runner.signal.SIGKILL)
        self.assertEqual(runner.ChildExit(-9, "partial", "timeout", timed_out=True), result)

    def test_interrupt_returns_partial_child_receipt(self):
        with (
            patch.object(runner.subprocess, "Popen") as popen,
            patch.object(runner.os, "killpg") as killpg,
        ):
            process = popen.return_value.__enter__.return_value
            process.pid = 2468
            process.returncode = -9
            process.communicate.side_effect = [KeyboardInterrupt(), ("partial", "signal")]
            result = runner.launch(["fake"])
        killpg.assert_called_once_with(2468, runner.signal.SIGKILL)
        self.assertEqual(runner.ChildExit(-9, "partial", "signal", interrupted=True), result)

    def test_idle_probe_rejects_incomplete_native_samples(self):
        with patch.object(runner.subprocess, "run") as invoke:
            invoke.return_value.stdout = (
                "CPU usage: 17.2% user, 76.4% sys, 6.4% idle\n"
                "CPU usage: 1.0% user, 1.0% sys, 98.0% idle\n"
            )
            self.assertEqual(98.0, runner.idle_percent("Darwin"))
            invoke.return_value.stdout = "CPU usage: 1.0% user, 1.0% sys, 98.0% idle\n"
            with self.assertRaisesRegex(runner.Rejected, "two CPU samples"):
                runner.idle_percent("Darwin")

    def test_child_interval_rejects_transient_background_cpu(self):
        # The surroundings look idle. During the child, 500 of 1000 ticks
        # were idle and this child consumed 100 of the remaining ticks.
        fake_usage = [SimpleNamespace(ru_utime=3.0, ru_stime=1.0),
                      SimpleNamespace(ru_utime=4.0, ru_stime=1.0)]
        with (
            patch.object(runner, "cpu_ticks", side_effect=[(10000, 8000), (11000, 8500)]),
            patch.object(runner.resource, "getrusage", side_effect=fake_usage),
            patch.object(runner.os, "sysconf", return_value=100),
        ):
            with self.assertRaises(runner.BusyHost):
                self.comparison(window=runner.cpu_window).child(ROW, "elapsed", 1, runner.REPLAY, DIGEST)
        self.assertEqual(98.0, self.entries[0]["idle_before"])
        self.assertEqual(60.0, self.entries[0]["idle_during"])
        self.assertEqual("failed", self.entries[0]["status"])
        self.assertIn("elapsed_ns", self.entries[0]["stdout"])

    def test_short_child_with_insufficient_counter_resolution_fails_closed(self):
        usage = SimpleNamespace(ru_utime=0.0, ru_stime=0.0)
        with (
            patch.object(runner, "cpu_ticks", side_effect=[(100, 80), (119, 99)]),
            patch.object(runner.resource, "getrusage", return_value=usage),
            patch.object(runner.os, "sysconf", return_value=100),
            patch.object(runner.time, "sleep") as sleep,
        ):
            with self.assertRaisesRegex(runner.Rejected, "too few CPU ticks"):
                self.comparison(window=runner.cpu_window).child(ROW, "rss", 1, runner.REPLAY, DIGEST)
        sleep.assert_not_called()
        self.assertEqual(19, self.entries[0]["cpu_total_ticks"])
        self.assertEqual("failed", self.entries[0]["status"])

    def test_cut_sequence_and_identity_must_match_each_seed(self):
        def wrong_release(command):
            payload = fake_payload(command)
            payload["diagnostics"]["cuts"][4]["cut"] = "after_cancellation"
            return runner.ChildExit(0, json.dumps(payload), RSS)

        def wrong_footprint(command):
            payload = fake_payload(command)
            payload["diagnostics"]["cuts"][4]["world_bytes"] += 1
            return runner.ChildExit(0, json.dumps(payload), RSS)

        for response, reason in ((wrong_release, "cut lifetimes"), (wrong_footprint, "footprint")):
            with self.subTest(reason=reason), self.assertRaisesRegex(runner.Rejected, reason):
                self.comparison(response=response).child(
                    ("rollback", 256), "diagnostics", 0, runner.CHECKPOINT, DIGEST,
                )

    def test_frozen_feature_mapping_is_bound_to_agreement(self):
        with tempfile.TemporaryDirectory() as path:
            root = Path(path)
            filled = {
                root / runner.FIXTURE: b"frozen fixture\n" + runner.BRIDGE,
                root / runner.BENCH / "Cargo.toml": b"original manifest\n" + runner.EXAMPLE_REGISTRATION,
                root / runner.TRACK / "branching-protocol.md": b"frozen protocol",
                root / "Cargo.lock": b"frozen lock",
                root / "receipt.log": b"saved receipt",
            }
            for filename, contents in filled.items():
                filename.parent.mkdir(parents=True, exist_ok=True)
                filename.write_bytes(contents)
            with (
                patch.object(runner, "ROOT", root),
                patch.object(runner, "FIXTURE_SHA256", runner.sha256(b"frozen fixture\n")),
                patch.object(runner, "BENCH_SHA256", runner.sha256(b"original manifest\n")),
                patch.object(runner, "PROTOCOL_SHA256", runner.sha256(b"frozen protocol")),
                patch.object(runner, "LOCK_SHA256", runner.sha256(b"frozen lock")),
                patch.object(runner, "AGREEMENT_SHA256", runner.sha256(b"saved receipt")),
                patch.object(runner, "capture", side_effect=lambda command: "source" if command[1] == "rev-parse" else ""),
            ):
                self.assertEqual("source", runner.manifest(root / "receipt.log", "Darwin")["source_commit"])
                (root / runner.BENCH / "Cargo.toml").write_bytes(b"edited manifest\n" + runner.EXAMPLE_REGISTRATION)
                with self.assertRaisesRegex(runner.Rejected, "feature mapping"):
                    runner.manifest(root / "receipt.log", "Darwin")

    def test_duplicate_json_fields_cannot_pass(self):
        def response(command):
            valid = ok(command)
            content = valid.stdout[:-1] + ', "outcomes": 128}'
            return runner.ChildExit(0, content, valid.stderr)

        with self.assertRaisesRegex(runner.Rejected, "duplicate JSON"):
            self.comparison(response=response).child(ROW, "rss", 1, runner.REPLAY, DIGEST)

    def test_failed_run_keeps_earlier_rows_out_of_final_summary(self):
        def incomplete(results):
            results.append({"earlier_row": "synthetic"})
            raise runner.Rejected("synthetic malformed data")

        with tempfile.TemporaryDirectory() as path:
            root = Path(path)
            with (
                patch.object(runner.tempfile, "gettempdir", return_value=path),
                patch.object(runner, "manifest", return_value={"source_commit": "synthetic"}),
                patch.object(runner, "idle_percent", return_value=98.0),
                patch.object(runner, "build", return_value=root / "fake-child"),
                patch.object(runner, "Comparison") as comparison,
            ):
                comparison.return_value.run.side_effect = incomplete
                summary = runner.run_to_disk(root, root / "agreement.log")
            self.assertEqual("failed", summary["status"])
            self.assertEqual([], summary["results"])
            self.assertEqual(summary, json.loads((root / "summary.json").read_text()))

    def test_busy_disk_receipt_never_builds_or_reports_samples(self):
        with tempfile.TemporaryDirectory() as path:
            root = Path(path)
            with (
                patch.object(runner.tempfile, "gettempdir", return_value=path),
                patch.object(runner, "manifest", return_value={"source_commit": "synthetic"}),
                patch.object(runner, "idle_percent", return_value=0.0),
                patch.object(runner, "build") as build,
            ):
                summary = runner.run_to_disk(root, root / "agreement.log")
            build.assert_not_called()
            self.assertEqual("blocked", summary["status"])
            self.assertEqual([], summary["results"])
            self.assertEqual(summary, json.loads((root / "summary.json").read_text()))
            receipts = [json.loads(line) for line in (root / "receipts.jsonl").read_text().splitlines()]
            self.assertEqual(["preflight", "failure"], [entry["kind"] for entry in receipts])


if __name__ == "__main__":
    unittest.main()
