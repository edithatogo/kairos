# Track 115 fresh-process comparison

The runner uses the six workloads, seed range, paired repetition count,
resource budgets and bootstrap rule in the frozen comparison protocol.
It uses the saved exact-agreement receipt from `149d2535`. The two strategies
share the fixture's model and use one optimized executable.
[Comparison protocol](../branching-protocol.md#matched-timing-and-memory-comparison).

From a clean Track 115 checkout on an otherwise idle macOS or Linux host,
invoke the runner with the retained agreement log and a new output directory
outside the checkout.

```bash
.venv/bin/python conductor/tracks/115-frontier-experiments/checkpoint-resource/run.py \
  --agreement-log /absolute/path/to/held-out.log \
  --output-dir /absolute/path/to/new-resource-receipt
```

The driver verifies the frozen input and package manifest hashes and builds
the locked Rust 1.99.1 example. One untimed child per strategy and row
establishes the batch digest before collecting either resource endpoint.
The RSS pass has its own untimed pair for each row. The driver records the
full balanced order before the first child.

The host must report at least 95% aggregate CPU idle immediately before
and after each child. The same floor applies to native CPU counters from
launch through reap, after subtracting CPU charged to the child. An
interval with too few ticks to resolve the 5-percentage-point idle allowance
fails the gate.

Elapsed time uses the child's monotonic clock. The independent RSS pass
uses macOS `/usr/bin/time -l` in bytes or GNU `/usr/bin/time -v` in KiB,
converted to bytes. Native RSS accounting enforces the 2 GiB budget for
every child, including warmups and diagnostics. The driver enforces the
60-second child budget and verifies the fixed identity and digest outside
the measurement interval. A separate pass records capture and restore time
and verifies the live-cut sequence and retained sizes for every replicate.

`receipts.jsonl` retains commands, exits, raw outputs, rejected samples and
incomplete pairs. `manifest.json` binds the source, toolchain, host, build
and binary. `summary.json` includes resource results only after the full
plan and final provenance checks pass. A blocked or failed run exits
nonzero and retains its raw receipts.

## Synthetic checks

```bash
.venv/bin/python -B -m unittest discover \
  -s conductor/tracks/115-frontier-experiments/checkpoint-resource -p test_run.py
```

The suite injects child exits, CPU observations and metrics. A native child
smoke can also use the `smoke` mode with depth 1 and seeds 9200–9207. Both
checks establish runner behavior. Resource qualification remains an idle-host
run with the fixed inputs and independent reproduction.
