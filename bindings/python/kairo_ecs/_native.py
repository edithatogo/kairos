"""Explicit C ABI v1 bindings. All scheduling and state transitions run in Rust."""

from __future__ import annotations

import ctypes
import os
import sys
from pathlib import Path
from threading import RLock
from typing import Any, Never, Self

from ._arrow import EventLogBatch
from ._errors import (
    NativeBackendUnavailable,
    NativeExecutionError,
    UnsupportedNativeOperation,
)
from ._types import EventId


class _Stats(ctypes.Structure):
    _fields_ = [
        ("current_time_ticks", ctypes.c_uint64),
        ("scheduled_events", ctypes.c_uint64),
        ("dispatched_events", ctypes.c_uint64),
        ("cancelled_events", ctypes.c_uint64),
        ("pending_events", ctypes.c_uint64),
    ]


class _ScheduledIdentity(ctypes.Structure):
    _fields_ = [
        ("event_handle", ctypes.c_uint64),
        ("event_id_index", ctypes.c_uint64),
        ("event_id_gen", ctypes.c_uint32),
        ("status", ctypes.c_int),
    ]


class _ArrowSchema(ctypes.Structure):
    pass


class _ArrowArray(ctypes.Structure):
    pass


_ArrowSchema._fields_ = [
    ("format", ctypes.c_char_p), ("name", ctypes.c_char_p),
    ("metadata", ctypes.c_void_p), ("flags", ctypes.c_int64),
    ("n_children", ctypes.c_int64),
    ("children", ctypes.POINTER(ctypes.POINTER(_ArrowSchema))),
    ("dictionary", ctypes.POINTER(_ArrowSchema)),
    ("release", ctypes.CFUNCTYPE(None, ctypes.POINTER(_ArrowSchema))),
    ("private_data", ctypes.c_void_p),
]
_ArrowArray._fields_ = [
    ("length", ctypes.c_int64), ("null_count", ctypes.c_int64),
    ("offset", ctypes.c_int64), ("n_buffers", ctypes.c_int64),
    ("n_children", ctypes.c_int64),
    ("buffers", ctypes.POINTER(ctypes.c_void_p)),
    ("children", ctypes.POINTER(ctypes.POINTER(_ArrowArray))),
    ("dictionary", ctypes.POINTER(_ArrowArray)),
    ("release", ctypes.CFUNCTYPE(None, ctypes.POINTER(_ArrowArray))),
    ("private_data", ctypes.c_void_p),
]


def _integer(value: int, bits: int, name: str, *, signed: bool = False) -> int:
    lower = -(1 << (bits - 1)) if signed else 0
    upper = (1 << (bits - int(signed))) - 1
    if type(value) is not int or not lower <= value <= upper:
        raise ValueError(f"{name} must be an integer in [{lower}, {upper}]")
    return value


class NativeSchedulerBridge:
    """Load an explicitly selected Rust library and validate its required engine ABI v1."""

    def __init__(self, lib_path: str | None = None) -> None:
        selected = lib_path or os.environ.get("KAIRO_ECS_FFI_LIBRARY")
        if not selected:
            raise NativeBackendUnavailable(
                "Rust native execution requires an absolute KAIRO_ECS_FFI_LIBRARY path; "
                "no host-language fallback is supported."
            )
        path = Path(selected)
        if not path.is_absolute() or not path.is_file():
            raise NativeBackendUnavailable(
                f"Rust native library must be an existing absolute file: {selected}"
            )
        try:
            self.lib_path = str(path.resolve(strict=True))
            library = ctypes.CDLL(self.lib_path)
            u64, i32, u32 = ctypes.c_uint64, ctypes.c_int32, ctypes.c_uint32
            version = library.kairo_ecs_ffi_version
            version.argtypes = []
            version.restype = u32
            abi = int(version())
            if abi != 1:
                raise NativeBackendUnavailable(f"Unsupported Rust ABI version {abi}; expected 1")

            signatures: dict[str, tuple[list[Any], Any]] = {
                "engine_new": ([], u64),
                "engine_free": ([u64], ctypes.c_int),
                "engine_reset": ([u64], ctypes.c_int),
                "engine_current_time": ([u64], u64),
                "schedule_at": ([u64, u64, i32, u32], u64),
                "schedule_after": ([u64, u64, i32, u32], u64),
                "cancel_event": ([u64, u64], ctypes.c_int),
                "step": ([u64], ctypes.c_int),
                "run_for": ([u64, u64], ctypes.c_int),
                "run_until": ([u64, u64], ctypes.c_int),
                "run_until_or_for": ([u64, u64, u64], ctypes.c_int),
                "stats": ([u64], _Stats),
                "last_error_message": ([], ctypes.c_char_p),
            }
            for name, (argtypes, restype) in signatures.items():
                function = getattr(library, f"kairo_ecs_{name}")
                function.argtypes = argtypes
                function.restype = restype
            optional = {
                "schedule_at_identified": ([u64, u64, i32, u32], _ScheduledIdentity),
                "export_event_log_arrow_schema": ([ctypes.POINTER(_ArrowSchema)], ctypes.c_int),
                "export_event_log_arrow_array": (
                    [ctypes.POINTER(u64), ctypes.POINTER(_ArrowArray)], ctypes.c_int,
                ),
            }
            for name, (argtypes, restype) in optional.items():
                function = getattr(library, f"kairo_ecs_{name}", None)
                if function is not None:
                    function.argtypes = argtypes
                    function.restype = restype
        except (OSError, AttributeError) as error:
            raise NativeBackendUnavailable(
                f"Unable to load the required Rust ABI from {selected}: {error}"
            ) from error
        self._lib = library
        self.available = True

    def get_version(self) -> int:
        """Read the actual native ABI version; never synthesize one."""
        return int(self._lib.kairo_ecs_ffi_version())


class NativeEngine:
    """Owned Rust engine; no host scheduler, RNG, state-transition or model fallback.

    ABI v1 exposes u64 ticks/handles, i32 priorities and u32 event kinds. Full
    dispatch snapshots use the existing Arrow v2 export. Identified submission
    requires its additive native symbol. There is no public RNG API or host
    scheduler fallback.
    """

    def __init__(self, lib_path: str | None = None) -> None:
        self._handle = 0
        self._lock = RLock()
        self._bridge = NativeSchedulerBridge(lib_path)
        self._lib = self._bridge._lib
        handle = int(self._lib.kairo_ecs_engine_new())
        if handle == 0:
            raise self._error("engine_new")
        self._handle = handle

    @property
    def backend(self) -> str:
        return "rust-c-abi-v1"

    @property
    def library_path(self) -> str:
        return self._bridge.lib_path

    def _error(self, operation: str) -> NativeExecutionError:
        detail = self._lib.kairo_ecs_last_error_message()
        text = detail.decode("utf-8", errors="replace") if detail else "unknown native error"
        return NativeExecutionError(f"Rust {operation} failed: {text}")

    def _open_handle(self) -> int:
        if self._handle == 0:
            raise NativeExecutionError("Rust engine is closed")
        return self._handle

    def _check_status(self, status: int, operation: str) -> None:
        if status != 0:
            raise self._error(operation)

    def stats(self) -> dict[str, int]:
        with self._lock:
            stats = self._lib.kairo_ecs_stats(self._open_handle())
            return {name: int(getattr(stats, name)) for name, _ in _Stats._fields_}

    @property
    def current_time_ticks(self) -> int:
        return self.stats()["current_time_ticks"]

    def schedule_at(self, at_ticks: int, *, priority: int = 0, kind: int = 0) -> int:
        return self._schedule("schedule_at", at_ticks, priority, kind)

    def schedule_after(self, after_ticks: int, *, priority: int = 0, kind: int = 0) -> int:
        return self._schedule("schedule_after", after_ticks, priority, kind)

    def _optional_symbol(self, name: str) -> Any:
        function = getattr(self._lib, f"kairo_ecs_{name}", None)
        if function is None:
            raise UnsupportedNativeOperation(
                f"Selected Rust library does not expose {name}; use a qualified native revision"
            )
        return function

    def schedule_at_identified(
        self, at_ticks: int, *, priority: int = 0, kind: int = 0,
    ) -> tuple[int, EventId]:
        """Return the cancellation handle and authoritative native event-log ID.

        The EventId belongs to this engine's current run; reset creates a new
        namespace. Callers own any payload snapshot and key it by this ID within
        that run. No Python value is inserted into the native event queue.
        """
        _integer(at_ticks, 64, "ticks")
        _integer(priority, 32, "priority", signed=True)
        _integer(kind, 32, "kind")
        with self._lock:
            handle = self._open_handle()
            result = self._optional_symbol("schedule_at_identified")(
                handle, at_ticks, priority, kind,
            )
            self._check_status(int(result.status), "schedule_at_identified")
            if result.event_handle == 0:
                raise NativeExecutionError("Rust identified submission returned no event handle")
            return int(result.event_handle), EventId(
                int(result.event_id_index), int(result.event_id_gen),
            )

    def event_log(self) -> EventLogBatch:
        """Copy the actual cumulative native Arrow v2 log into existing DTOs.

        Requires PyArrow and the native schema/array exports. The returned
        values survive reset/close. This is a snapshot copy, not zero-copy or
        payload serialization; cancelled and dispatched rows remain distinct.
        """
        try:
            import pyarrow as pa
        except ModuleNotFoundError as error:
            raise RuntimeError("pyarrow is required for native event-log snapshots") from error
        with self._lock:
            handle = ctypes.c_uint64(self._open_handle())
            export_schema = self._optional_symbol("export_event_log_arrow_schema")
            export_array = self._optional_symbol("export_event_log_arrow_array")
            schema, array = _ArrowSchema(), _ArrowArray()
            try:
                self._check_status(
                    int(export_schema(ctypes.byref(schema))), "export_event_log_arrow_schema",
                )
                self._check_status(
                    int(export_array(ctypes.byref(handle), ctypes.byref(array))),
                    "export_event_log_arrow_array",
                )
                batch = pa.RecordBatch._import_from_c(
                    ctypes.addressof(array), ctypes.addressof(schema),
                )
                # The C ABI's v2 strings use 64-bit offsets (LargeUtf8).
                # DTO serialization separately uses Utf8; no physical-schema
                # or zero-copy equivalence between those profiles is implied.
                native_types = EventLogBatch._pyarrow_types()
                for name, dtype in native_types.items():
                    if pa.types.is_string(dtype):
                        native_types[name] = pa.large_string()
                expected = EventLogBatch._pyarrow_schema(pa, native_types)
                if not batch.schema.equals(expected, check_metadata=True):
                    raise NativeExecutionError("Rust event-log schema does not match Arrow v2")
                return EventLogBatch.from_pyarrow_table(pa.Table.from_batches([batch]))
            finally:
                # Import transfers ownership and nulls the release slots. On
                # earlier failure release only descriptors still owned here.
                if array.release:
                    array.release(ctypes.byref(array))
                if schema.release:
                    schema.release(ctypes.byref(schema))

    def _schedule(self, operation: str, ticks: int, priority: int, kind: int) -> int:
        _integer(ticks, 64, "ticks")
        _integer(priority, 32, "priority", signed=True)
        _integer(kind, 32, "kind")
        with self._lock:
            result = int(getattr(self._lib, f"kairo_ecs_{operation}")(
                self._open_handle(), ticks, priority, kind,
            ))
            if result == 0:
                raise self._error(operation)
            return result

    def cancel(self, event_handle: int) -> bool:
        _integer(event_handle, 64, "event_handle")
        with self._lock:
            status = int(self._lib.kairo_ecs_cancel_event(self._open_handle(), event_handle))
            if status == 2:  # KAIRO_ECS_ERR_NOT_FOUND, including already dispatched events.
                return False
            self._check_status(status, "cancel_event")
            return True

    def _advance(self, operation: str, *arguments: int) -> int:
        with self._lock:
            before = self.stats()["dispatched_events"]
            status = int(getattr(self._lib, f"kairo_ecs_{operation}")(
                self._open_handle(), *arguments,
            ))
            self._check_status(status, operation)
            return self.stats()["dispatched_events"] - before

    def step(self) -> bool:
        return self._advance("step") == 1

    def run_for(self, max_events: int) -> int:
        return self._advance("run_for", _integer(max_events, 64, "max_events"))

    def run_until(self, time_limit_ticks: int) -> int:
        return self._advance("run_until", _integer(time_limit_ticks, 64, "time_limit_ticks"))

    def run_until_or_for(self, time_limit_ticks: int, max_events: int) -> int:
        return self._advance(
            "run_until_or_for", _integer(time_limit_ticks, 64, "time_limit_ticks"),
            _integer(max_events, 64, "max_events"),
        )

    def reset(self) -> None:
        with self._lock:
            self._check_status(self._lib.kairo_ecs_engine_reset(self._open_handle()), "engine_reset")

    def close(self) -> None:
        with self._lock:
            if self._handle:
                handle, self._handle = self._handle, 0
                self._check_status(self._lib.kairo_ecs_engine_free(handle), "engine_free")

    def __reduce_ex__(self, _protocol: int) -> Never:
        raise TypeError("NativeEngine owns a Rust handle and cannot be copied or serialized")

    def __enter__(self) -> Self:
        self._open_handle()
        return self

    def __exit__(self, *_exc: object) -> None:
        self.close()

    def __del__(self) -> None:
        # Prefer explicit close/context-manager use. Never retry a failed free.
        if getattr(self, "_handle", 0):
            handle, self._handle = self._handle, 0
            self._lib.kairo_ecs_engine_free(handle)


def native_extension_status() -> dict[str, Any]:
    """Report discovery only; file existence never proves native execution."""
    suffix = ".dylib" if sys.platform == "darwin" else ".dll" if sys.platform == "win32" else ".so"
    prefix = "" if sys.platform == "win32" else "lib"
    selected = os.environ.get("KAIRO_ECS_FFI_LIBRARY")
    return {
        "native_library": selected or f"{prefix}kairo_ecs_ffi{suffix}",
        "artifact_present": bool(selected and Path(selected).is_file()),
        "compiled": False,
        "status": "not_loaded" if selected else "not_configured",
        "bridge": "NativeEngine",
        "fallback_supported": False,
    }
