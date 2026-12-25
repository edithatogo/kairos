"""Qualify retained Rust IPC/Parquet fixtures with independent Linux readers.

The archived PyArrow oracle fixes the existing native IPC goldens. Additional
values come from the two Rust fixture producers. Polars reads the files itself;
it never receives a DataFrame converted from the PyArrow result.
"""

from __future__ import annotations

import datetime
import hashlib
import importlib.metadata
import io
import json
import os
from pathlib import Path
import platform
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
ORACLE = ROOT / "conductor/archive/51-parallel-io-arrow-checkpoint-export/evidence/verify-native-ipc.py"
VERSIONS = {"pyarrow": "26.0.1", "polars": "2.2.0", "polars-runtime-32": "2.2.0"}
SOURCES = [
    "Cargo.lock", "tests/fixtures/cohort-consumer/Cargo.lock",
    ".github/workflows/arrow-platform.yml", "scripts/python_runtime.py",
    "crates/kairo-ecs-arrow/tests/native_parallel_ipc.rs",
    "crates/kairo-ecs-arrow/tests/track70_file_metadata.rs",
    "tests/interop/arrow_readers.py", "tests/interop/requirements-linux.lock",
    str(ORACLE.relative_to(ROOT)),
]
META = {b"careops.schema": b"careops.tests.files.v2",
        b"careops.run_id": b"metadata-run", b"careops.time_unit": b"second"}
EVENT_META = META | {b"careops.schema": b"kairo_ecs.event_log.v2"}
FRAME = {"id": [2**64 - 1, 0], "label": ['x,"y\nline', "雪"], "value": [None, 1.5]}
EVENTS = {
    "schema_version": [2, 2], "run_id": ["metadata-run"] * 2,
    "event_id_index": [1, 2], "event_id_gen": [0, 0],
    "entity_id_index": [None, None], "entity_id_gen": [None, None],
    "time_ticks_hi": [0, 0], "time_ticks_lo": [1, 2],
    "time_scale": ["second"] * 2, "priority": [0, 0], "sequence": [1, 2],
    "event_kind": ["capture"] * 2, "status": ["dispatched"] * 2,
    "payload_ref": [None, None],
}


def digest(path: Path) -> str:
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def output(*command: str) -> str:
    return subprocess.check_output(command, cwd=ROOT, text=True).strip()


def fixture_hashes(directory: Path) -> dict[str, str]:
    return {str(path.relative_to(directory)): digest(path)
            for folder in (directory / "ipc", directory / "metadata")
            for path in sorted(folder.rglob("*")) if path.is_file()}


def verify(directory: Path, receipt: dict) -> None:
    if sys.flags.optimize or platform.system() != "Linux" or platform.machine() != "x86_64":
        raise RuntimeError("Require Linux x86_64 and enabled Python assertions")
    sys.path.insert(0, str(ROOT / "scripts"))
    from python_runtime import verify_current
    verify_current(ROOT)
    if os.environ.get("POLARS_SKIP_CPU_CHECK"):
        raise RuntimeError("Polars CPU compatibility checks must remain enabled")
    versions = {name: importlib.metadata.version(name) for name in VERSIONS}
    if versions != VERSIONS:
        raise RuntimeError(f"Reader versions differ from the qualified profile: {versions}")
    import pyarrow as pa
    import pyarrow.parquet as pq
    import polars as pl
    assert (pa.__version__, pl.__version__) == (VERSIONS["pyarrow"], VERSIONS["polars"])
    receipt["readers"] = versions
    receipt["python"] = {"version": sys.version, "executable": sys.executable, "prefix": sys.prefix}
    source = {"commit": output("git", "rev-parse", "HEAD"),
              "tree": output("git", "rev-parse", "HEAD^{tree}")}
    assert json.loads((directory / "source.json").read_text()) == source
    output("git", "diff", "--exit-code", "HEAD")
    receipt["source"] = source
    receipt["source_sha256"] = {name: digest(ROOT / name) for name in SOURCES}
    receipt["rustc"] = output("rustc", "-Vv")
    receipt["cargo"] = output("cargo", "-V")
    receipt["github_sha"] = os.environ.get("GITHUB_SHA")
    event_path = os.environ.get("GITHUB_EVENT_PATH")
    event = json.loads(Path(event_path).read_text()) if event_path else {}
    receipt["pull_request_head"] = event.get("pull_request", {}).get("head", {}).get("sha")

    binaries = {}
    for line in (directory / "native-tests.jsonl").read_text().splitlines():
        try:
            item = json.loads(line)
        except json.JSONDecodeError:
            continue
        name = item.get("target", {}).get("name")
        if item.get("reason") == "compiler-artifact" and item.get("executable") and name in {
            "native_parallel_ipc", "track70_file_metadata"
        }:
            binary = Path(item["executable"])
            binaries[name] = {"path": str(binary), "sha256": digest(binary),
                              "features": item.get("features", [])}
    assert set(binaries) == {"native_parallel_ipc", "track70_file_metadata"}, binaries
    receipt["producer_binaries"] = binaries
    before = fixture_hashes(directory)
    assert before, "No retained fixtures"
    receipt["fixture_sha256"] = before

    ipc_dir, metadata_dir = directory / "ipc", directory / "metadata"
    oracle_command = [sys.executable, "-I", "-B", str(ORACLE), str(ipc_dir)]
    oracle = subprocess.run(oracle_command, cwd=ROOT, text=True, capture_output=True)
    oracle_log = directory / "archived-pyarrow-oracle.log"
    oracle_log.write_text(oracle.stdout + oracle.stderr)
    receipt["archived_oracle"] = {"command": oracle_command, "exit_code": oracle.returncode,
                                  "log_sha256": digest(oracle_log)}
    assert oracle.returncode == 0, oracle.stdout + oracle.stderr
    results = receipt["cases"] = []

    event_types = {name: pl.String for name in EVENTS}
    event_types.update(schema_version=pl.UInt16, event_id_index=pl.UInt64,
                       event_id_gen=pl.UInt32, entity_id_index=pl.UInt64,
                       entity_id_gen=pl.UInt32, time_ticks_hi=pl.UInt64,
                       time_ticks_lo=pl.UInt64, priority=pl.Int32, sequence=pl.UInt64)
    frame_types = {"id": pl.UInt64, "label": pl.String, "value": pl.Float64}

    def read(path, expected, types, metadata=None, batch_rows=None):
        if path.suffix == ".parquet":
            reader = pq.ParquetFile(path)
            table = reader.read()
            observed_metadata = reader.metadata.metadata or {}
            for index in range(reader.metadata.num_row_groups):
                group = reader.metadata.row_group(index)
                assert all(group.column(i).compression == "ZSTD" for i in range(group.num_columns))
            frame = pl.read_parquet(path, use_pyarrow=False)
        else:
            with pa.ipc.open_stream(path) as reader:
                schema, batches = reader.schema, list(reader)
            table = pa.Table.from_batches(batches, schema=schema)
            observed_metadata = schema.metadata or {}
            if batch_rows is not None:
                assert [batch.num_rows for batch in batches] == batch_rows
            frame = pl.read_ipc_stream(path, use_pyarrow=False)
        table.validate(full=True)
        assert table.schema.names == frame.columns == list(expected)
        assert table.to_pydict() == frame.to_dict(as_series=False) == expected, path
        assert dict(frame.schema) == types, (path, frame.schema)
        for key, value in (metadata or {}).items():
            assert observed_metadata.get(key) == value, (path, key, observed_metadata)
        results.append({"file": str(path.relative_to(directory)), "rows": table.num_rows,
                        "pyarrow_schema": str(table.schema), "polars_schema": str(frame.schema)})
        return table

    # The unmodified archived oracle above independently fixes these goldens.
    native_types = {
        "events.arrows": event_types,
        "world.arrows": {"entity_id": pl.UInt64, "generation": pl.UInt32, "active": pl.Boolean},
        "checkpoint.arrows": {
            "checkpoint_id": pl.String, "format": pl.String, "run_id": pl.String,
            "event_schema_fingerprint": pl.String, "event_row_count": pl.UInt64,
            "manifest_checksum": pl.UInt64,
            "blocks": pl.List(pl.Struct({"offset_bytes": pl.UInt64, "byte_len": pl.UInt64,
                                         "row_count": pl.UInt64})),
        },
    }
    native = {}
    for name, types in native_types.items():
        with pa.ipc.open_stream(ipc_dir / name) as stream:
            expected = stream.read_all().to_pydict()
        native[name] = read(ipc_dir / name, expected, types, batch_rows=[len(next(iter(expected.values())))])
    event_table = native["events.arrows"]
    for name, expected, lengths in [
        ("empty-events.arrows", {key: [] for key in event_types}, []),
        ("events-multibatch.arrows", event_table.to_pydict(), [1, 2]),
    ]:
        table = read(ipc_dir / name, expected, event_types,
                     {b"kairo.stream": b"kairo_ecs.event_log.v2"}, lengths)
        assert table.schema.equals(event_table.schema, check_metadata=True)

    extremes = EVENTS | {"time_ticks_hi": [0, 2**64 - 1], "time_ticks_lo": [0, 2**64 - 1]}
    for stem, expected, types, metadata in [
        ("table", FRAME, frame_types, META),
        ("empty-table", {key: [] for key in FRAME}, frame_types, META),
        ("extreme-events", extremes, event_types, EVENT_META),
    ]:
        for extension in ("arrow", "parquet"):
            table = read(metadata_dir / f"{stem}.{extension}", expected, types, metadata)
            for field in table.schema:
                dtype = types[field.name]
                expected_type = {pl.UInt16: pa.uint16(), pl.UInt32: pa.uint32(),
                                 pl.UInt64: pa.uint64(), pl.Int32: pa.int32(),
                                 pl.Float64: pa.float64()}.get(dtype)
                if dtype == pl.String:
                    expected_type = pa.string_view() if extension == "parquet" else pa.large_string()
                assert field.type == expected_type, field

    run_dir = metadata_dir / "metadata-run-rep0"
    manifest = json.loads((run_dir / "run_manifest.json").read_text())
    for key, value in {"schema": "kairo_ecs.run_manifest.v1", "run_id": "metadata-run",
                       "replication_id": 0, "seed": 7, "time_scale": "second",
                       "effective_input_hash": "ab" * 32, "raw_input_hash": None,
                       "content_hash_algorithm": "kairo-fnv1a64", "table_dir": ".",
                       "status": "Completed"}.items():
        assert manifest[key] == value, key
    assert len(manifest["parts"]) == 2
    for index, part in enumerate(manifest["parts"], 1):
        assert part["part_id"] == part["sequence_first"] == part["sequence_last"] == index
        assert part["row_count"] == 1 and part["file_name"] == f"part-{index:05}.parquet"
        read(run_dir / part["file_name"], {key: [values[index - 1]] for key, values in EVENTS.items()},
             event_types, EVENT_META)

    # Real malformed-file controls, following the existing Track 51 reader.
    for filename, readers in [
        ("table.arrow", [lambda data: pa.ipc.open_stream(data).read_all(),
                         lambda data: pl.read_ipc_stream(data, use_pyarrow=False)]),
        ("table.parquet", [pq.read_table, lambda data: pl.read_parquet(data, use_pyarrow=False)]),
    ]:
        raw = (metadata_dir / filename).read_bytes()
        for reader in readers:
            try:
                reader(io.BytesIO(raw[:len(raw) // 2]))
            except (pa.ArrowInvalid, OSError, pl.exceptions.PolarsError):
                continue
            raise AssertionError(f"Truncated {filename} was accepted")
    assert len(results) == 13, len(results)
    assert fixture_hashes(directory) == before, "Fixture bytes changed while reading"
    assert output("git", "rev-parse", "HEAD") == source["commit"]
    assert output("git", "rev-parse", "HEAD^{tree}") == source["tree"]
    output("git", "diff", "--exit-code", "HEAD")
    receipt["status"] = "pass"


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("Usage: arrow_readers.py FRESH_QUALIFICATION_DIRECTORY")
    directory = Path(sys.argv[1]).resolve(strict=True)
    destination = directory / "readers.json"
    if destination.exists():
        raise RuntimeError("Refusing to overwrite an existing reader receipt")
    receipt = {"status": "fail", "command": sys.argv, "cwd": str(Path.cwd()),
               "started_utc": datetime.datetime.now(datetime.timezone.utc).isoformat(),
               "scope": "Linux x86_64 file readers; native C Data ownership is qualified separately"}
    try:
        verify(directory, receipt)
    except BaseException as error:
        receipt["error"] = {"type": type(error).__name__, "message": str(error)}
        raise
    finally:
        receipt["finished_utc"] = datetime.datetime.now(datetime.timezone.utc).isoformat()
        with destination.open("x", encoding="utf-8") as stream:
            json.dump(receipt, stream, ensure_ascii=False, indent=2)
            stream.write("\n")
    print(json.dumps({"status": receipt["status"], "cases": len(receipt["cases"]),
                      "source": receipt["source"], "readers": receipt["readers"]}, indent=2))


if __name__ == "__main__":
    main()
