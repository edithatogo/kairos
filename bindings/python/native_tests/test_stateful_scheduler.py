"""Stateful ABI controls for prospective consumers, using the actual Rust engine.

These tests require the same explicit native library as test_native_engine.py.
They do not emulate dispatch, attach host payloads, or qualify an application
adapter. The typed Rust trajectory tests cover complete dispatched records.
"""

from __future__ import annotations

import unittest

from kairo_ecs import NativeEngine, NativeExecutionError


class _IntegerSubclass(int):
    """The public binding requires exact built-in integers, including priorities."""


class StatefulSchedulerTests(unittest.TestCase):
    def test_zero_budget_continuation_and_later_equal_tick_submissions(self) -> None:
        with NativeEngine() as engine:
            old_first = engine.schedule_at(20, kind=200)
            early = engine.schedule_at(10, kind=100)
            urgent = engine.schedule_at(20, priority=-1, kind=199)
            old_second = engine.schedule_at(20, kind=201)
            initial = engine.stats()
            self.assertEqual(initial, {
                "current_time_ticks": 0, "scheduled_events": 4,
                "dispatched_events": 0, "cancelled_events": 0, "pending_events": 4,
            })
            self.assertEqual(engine.run_for(0), 0)
            self.assertEqual(engine.run_until_or_for(20, 0), 0)
            self.assertEqual(engine.stats(), initial)

            self.assertEqual(engine.run_for(1), 1)
            self.assertFalse(engine.cancel(early))
            self.assertEqual(engine.current_time_ticks, 10)
            self.assertEqual(engine.stats()["pending_events"], 3)
            same_now = engine.schedule_at(10, priority=-(1 << 31), kind=99)
            new_last = engine.schedule_at(20, kind=202)
            before_pause = engine.stats()
            self.assertEqual(engine.run_for(0), 0)
            self.assertEqual(engine.stats(), before_pause)
            self.assertEqual(engine.run_for(2), 2)
            self.assertFalse(engine.cancel(same_now))
            self.assertFalse(engine.cancel(urgent))
            self.assertEqual(engine.stats(), {
                "current_time_ticks": 20, "scheduled_events": 6,
                "dispatched_events": 3, "cancelled_events": 0, "pending_events": 3,
            })

            # A completed handle is no longer cancellable. Equal-priority ties
            # preserve original submission order across separate budget calls.
            for handle, pending in ((old_first, 2), (old_second, 1), (new_last, 0)):
                self.assertTrue(engine.step())
                self.assertFalse(engine.cancel(handle))
                self.assertEqual(engine.stats()["pending_events"], pending)
            final = engine.stats()
            self.assertEqual(final["dispatched_events"], 6)
            self.assertEqual(engine.run_for((1 << 64) - 1), 0)
            self.assertEqual(engine.run_for(0), 0)
            self.assertEqual(engine.stats(), final)

    def test_argument_refusals_preserve_pending_work_and_statistics(self) -> None:
        with NativeEngine() as engine:
            pending = engine.schedule_at(8, priority=-(1 << 31), kind=7)
            initial = engine.stats()
            wrong_types = (True, False, 1.0, "1", _IntegerSubclass(1))
            for value in (*wrong_types, -1, 1 << 64):
                with self.subTest(argument="ticks", value=repr(value)):
                    for operation in (engine.schedule_at, engine.schedule_after):
                        with self.assertRaises(ValueError):
                            operation(value)
                        self.assertEqual(engine.stats(), initial)
                with self.subTest(argument="budget", value=repr(value)):
                    with self.assertRaises(ValueError):
                        engine.run_for(value)
                    with self.assertRaises(ValueError):
                        engine.run_until_or_for(8, value)
                    self.assertEqual(engine.stats(), initial)
            for value in (*wrong_types, -(1 << 31) - 1, 1 << 31):
                with self.subTest(argument="priority", value=repr(value)):
                    with self.assertRaises(ValueError):
                        engine.schedule_at(8, priority=value)
                    self.assertEqual(engine.stats(), initial)
            for value in (*wrong_types, -1, 1 << 32):
                with self.subTest(argument="kind", value=repr(value)):
                    with self.assertRaises(ValueError):
                        engine.schedule_at(8, kind=value)
                    self.assertEqual(engine.stats(), initial)
            self.assertEqual(engine.run_for(1), 1)
            self.assertFalse(engine.cancel(pending))
            self.assertEqual(engine.current_time_ticks, 8)
            self.assertEqual(engine.stats()["pending_events"], 0)

    def test_past_time_and_relative_overflow_refuse_without_losing_future_work(self) -> None:
        with NativeEngine() as engine:
            engine.schedule_at(5)
            future = engine.schedule_at((1 << 64) - 1, priority=(1 << 31) - 1)
            self.assertEqual(engine.run_for(1), 1)
            before = engine.stats()
            with self.assertRaisesRegex(NativeExecutionError, "precedes"):
                engine.schedule_at(4)
            self.assertEqual(engine.stats(), before)
            with self.assertRaisesRegex(NativeExecutionError, "range exceeded"):
                engine.schedule_after((1 << 64) - 1)
            self.assertEqual(engine.stats(), before)
            at_now = engine.schedule_after(0, priority=-(1 << 31))
            self.assertTrue(engine.step())
            self.assertFalse(engine.cancel(at_now))
            self.assertEqual(engine.current_time_ticks, 5)
            self.assertEqual(engine.run_for(1), 1)
            self.assertFalse(engine.cancel(future))
            self.assertEqual(engine.stats(), {
                "current_time_ticks": (1 << 64) - 1, "scheduled_events": 3,
                "dispatched_events": 3, "cancelled_events": 0, "pending_events": 0,
            })

    def test_time_bound_does_not_advance_an_idle_clock_or_consume_future_work(self) -> None:
        with NativeEngine() as engine:
            first = engine.schedule_at(5)
            second = engine.schedule_at(7)
            self.assertEqual(engine.run_until_or_for(6, 10), 1)
            self.assertFalse(engine.cancel(first))
            self.assertEqual(engine.current_time_ticks, 5)
            paused = engine.stats()
            self.assertEqual(engine.run_until(6), 0)
            self.assertEqual(engine.run_until(4), 0)
            self.assertEqual(engine.stats(), paused)
            self.assertEqual(engine.run_until_or_for(7, 1), 1)
            self.assertFalse(engine.cancel(second))
            self.assertEqual(engine.current_time_ticks, 7)
