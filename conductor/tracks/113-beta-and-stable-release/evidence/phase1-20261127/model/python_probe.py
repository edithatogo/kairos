import importlib.metadata
import os
import pickle
import platform
import sys
from pathlib import Path

import kairo_ecs

BOOKINGS = (
    ("tail", 11, -20),
    ("tie-b", 7, 0),
    ("front", 5, 50),
    ("tie-a", 7, 0),
    ("late-priority", 7, 3),
    ("lead", 7, -1),
    ("drop", 7, -5),
)


def main():
    library = Path(sys.argv[1]).resolve(strict=True)
    prefix = Path(sys.argv[2]).resolve(strict=True)
    assert sys.version_info[:3] == (3, 15, 2) and sys.version_info.releaselevel == "final"
    assert sys.implementation.name == "cpython" and platform.machine() == "arm64"
    assert Path(sys.prefix).resolve() == prefix and sys.prefix != sys.base_prefix
    assert Path(kairo_ecs.__file__).resolve().is_relative_to(prefix)
    dist = importlib.metadata.distribution("kairo-ecs")
    assert dist.version == "0.4.0b1"
    assert dist.metadata["License-Expression"] == "Apache-2.0"
    print(f"{sys.version=} {sys.executable=} {sys.prefix=}", file=sys.stderr)
    print(f"Installed distribution {dist.version}: {kairo_ecs.__file__}", file=sys.stderr)
    print(f"Native library: {library}", file=sys.stderr)
    assert "KAIRO_ECS_FFI_LIBRARY" not in os.environ
    try:
        kairo_ecs.NativeEngine()
    except kairo_ecs.NativeBackendUnavailable:
        pass
    else:
        raise AssertionError("NativeEngine admitted an unspecified library")

    print("ordinal,tick,event")
    previous = set()
    for n in range(len(BOOKINGS)):
        with kairo_ecs.NativeEngine(str(library)) as engine:
            assert engine.backend == "rust-c-abi-v1" and Path(engine.library_path) == library
            handles = {
                label: engine.schedule_at(tick, priority=priority, kind=index)
                for index, (label, tick, priority) in enumerate(BOOKINGS)
            }
            assert len(set(handles.values())) == len(BOOKINGS)
            assert engine.cancel(handles.pop("drop"))
            for _ in range(n):
                assert engine.step()
            if n == len(handles):
                assert not engine.step()
            stats = engine.stats()
            tick = engine.current_time_ticks
            assert stats == {
                "current_time_ticks": tick,
                "scheduled_events": len(BOOKINGS),
                "dispatched_events": n,
                "cancelled_events": 1,
                "pending_events": len(handles) - n,
            }
            retired = {label for label, event in handles.items() if not engine.cancel(event)}
            assert previous <= retired
            if n:
                (newly_retired,) = retired - previous
                print(f"{n},{tick},{newly_retired}")
            else:
                assert retired == set() and tick == 0
            previous = retired
            before_reset = engine.schedule_after(1)
            engine.reset()
            assert not engine.cancel(before_reset)
            assert engine.current_time_ticks == 0 and engine.stats()["pending_events"] == 0
            try:
                pickle.dumps(engine)
            except TypeError as error:
                assert "owns a Rust handle" in str(error)
            else:
                raise AssertionError("Pickle accepted an owned native engine")
        try:
            engine.step()
        except kairo_ecs.NativeExecutionError:
            pass
        else:
            raise AssertionError("A closed engine executed another step")


if __name__ == "__main__":
    main()
