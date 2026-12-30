"""Actual native submission identities and copied Arrow log interoperability."""

from __future__ import annotations

import copy
import unittest

from kairo_ecs import EventLogBatch, EventStatus, NativeEngine, NativeExecutionError


class NativeEventLogIdentityTests(unittest.TestCase):
    def test_payload_identity_joins_actual_partial_and_continued_dispatches(self) -> None:
        payload = {"stage": "support", "units": 3, "missing_cost": None,
                   "protected": True, "publication_hold": "synthetic-only",
                   "nested": {"labels": ["first"]}}
        with NativeEngine() as engine:
            # Snapshotting is caller data policy, not another simulation engine.
            first_payload = copy.deepcopy(payload)
            first_handle, first_id = engine.schedule_at_identified(20, priority=0, kind=7)
            payload["nested"]["labels"].append("changed after submission")
            second_handle, second_id = engine.schedule_at_identified(10, priority=-1, kind=7)
            payloads = {first_id: first_payload, second_id: copy.deepcopy(payload)}
            self.assertNotEqual(first_id, second_id)
            self.assertNotEqual(first_handle, second_handle)
            self.assertEqual(engine.event_log().records, ())
            self.assertEqual(engine.run_for(0), 0)
            self.assertEqual(engine.event_log().records, ())
            self.assertEqual(engine.run_for(1), 1)
            partial = engine.event_log()
            self.assertEqual([row.event_id for row in partial.records], [second_id])
            self.assertEqual(partial.records[0].time_ticks, 10)
            self.assertEqual(partial.records[0].priority, -1)
            self.assertEqual(partial.records[0].event_kind, "custom:7")
            self.assertEqual(partial.records[0].status, EventStatus.DISPATCHED)
            self.assertEqual(engine.stats()["pending_events"], 1)
            _, later_id = engine.schedule_at_identified(20, priority=0, kind=7)
            payloads[later_id] = {"stage": "follow-up", "units": 0}
            self.assertEqual(engine.run_for(10), 2)
            complete = engine.event_log()
            self.assertEqual([row.event_id for row in complete.records],
                             [second_id, first_id, later_id])
            self.assertEqual([row.sequence for row in complete.records], [0, 1, 2])
            self.assertEqual([payloads[row.event_id]["stage"] for row in complete.records],
                             ["support", "support", "follow-up"])
            self.assertEqual(payloads[first_id]["nested"]["labels"], ["first"])
            self.assertIsNone(payloads[first_id]["missing_cost"])
            self.assertTrue(payloads[first_id]["protected"])
            self.assertEqual(payloads[first_id]["publication_hold"], "synthetic-only")
            self.assertEqual(len(partial.records), 1)
        # Copies own their Python values after the native engine has been freed.
        self.assertEqual([row.time_ticks for row in complete.records], [10, 20, 20])
        table = complete.to_pyarrow_table()
        self.assertEqual(EventLogBatch.from_pyarrow_table(table), complete)
        import pyarrow as pa
        from pyarrow import ipc

        sink = pa.BufferOutputStream()
        with ipc.new_stream(sink, table.schema) as writer:
            writer.write_table(table)
        decoded = ipc.open_stream(sink.getvalue()).read_all()
        self.assertEqual(decoded.schema, table.schema)
        self.assertEqual(decoded.column("event_id_index").to_pylist(),
                         [second_id.index, first_id.index, later_id.index])
        self.assertEqual(decoded.column("time_ticks_lo").to_pylist(), [10, 20, 20])
        self.assertEqual(decoded.column("priority").to_pylist(), [-1, 0, 0])
        self.assertEqual(decoded.column("entity_id_index").to_pylist(), [None, None, None])
        self.assertEqual(EventLogBatch.from_pyarrow_table(decoded), complete)

    def test_cancelled_identity_and_copied_log_survive_reset_and_close(self) -> None:
        with NativeEngine() as engine:
            handle, identity = engine.schedule_at_identified(5, priority=-(1 << 31), kind=0)
            self.assertTrue(engine.cancel(handle))
            snapshot = engine.event_log()
            self.assertEqual(len(snapshot.records), 1)
            row = snapshot.records[0]
            self.assertEqual(row.event_id, identity)
            self.assertEqual(row.status, EventStatus.CANCELLED)
            self.assertEqual(row.time_ticks, 5)
            self.assertEqual(row.priority, -(1 << 31))
            self.assertIsNone(row.entity_id)
            self.assertIsNone(row.payload_ref)
            engine.reset()
            self.assertEqual(engine.event_log().records, ())
            new_handle, new_identity = engine.schedule_at_identified(5, kind=(1 << 32) - 1)
            self.assertNotEqual(new_handle, handle)
            self.assertEqual(new_identity, identity)  # A new run's ID namespace.
            self.assertFalse(engine.cancel(handle))
            self.assertTrue(engine.step())
            current = engine.event_log()
            self.assertEqual(current.records[0].status, EventStatus.DISPATCHED)
            self.assertEqual(current.records[0].event_kind, "custom:4294967295")
            self.assertEqual(snapshot.records[0].status, EventStatus.CANCELLED)
        self.assertEqual(snapshot.records[0].event_id, identity)
        self.assertEqual(current.records[0].event_id, new_identity)

    def test_identified_refusals_preserve_state_and_zero_index_is_valid(self) -> None:
        with NativeEngine() as engine:
            initial = engine.stats()
            for tick, priority, kind in ((True, 0, 0), (1.0, 0, 0), (-1, 0, 0),
                                         (1 << 64, 0, 0), (0, True, 0),
                                         (0, 1 << 31, 0), (0, 0, 1 << 32)):
                with self.subTest(tick=tick, priority=priority, kind=kind):
                    with self.assertRaises(ValueError):
                        engine.schedule_at_identified(tick, priority=priority, kind=kind)
                    self.assertEqual(engine.stats(), initial)
                    self.assertEqual(engine.event_log().records, ())
            handle, identity = engine.schedule_at_identified(5)
            self.assertGreater(handle, 0)
            self.assertEqual(identity.index, 0)
            self.assertEqual(engine.run_for(1), 1)
            before = engine.stats()
            before_log = engine.event_log()
            with self.assertRaisesRegex(NativeExecutionError, "precedes"):
                engine.schedule_at_identified(4)
            self.assertEqual(engine.stats(), before)
            self.assertEqual(engine.event_log(), before_log)
            _, maximum = engine.schedule_at_identified((1 << 64) - 1, priority=(1 << 31) - 1)
            self.assertTrue(engine.step())
            self.assertEqual(engine.event_log().records[-1].event_id, maximum)
            self.assertEqual(engine.event_log().records[-1].time_ticks, (1 << 64) - 1)
        with self.assertRaises(NativeExecutionError):
            engine.event_log()
        with self.assertRaises(NativeExecutionError):
            engine.schedule_at_identified(6)
