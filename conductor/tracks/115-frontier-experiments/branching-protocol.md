# Checkpoint Branching Held-Out Protocol

This is the first CPU-only comparison for the
[policy-branching question](../../frontier-programme-20261107.md). It tests
semantics before any runtime, memory, variance-reduction or novelty claim.
The [Rust fixture and oracle](../../../crates/kairo-ecs-bench/tests/held_out_checkpoint_branching.rs)
and this protocol are fixed together in the run's source commit. The
[handoff](handoff.md) records review and execution.

## Fixture

Start with two synthetic entities A and B. At tick 2, dispatch their services
in order A then B and consume each entity's first service-purpose draw.
Leave A and B's next services pending at tick 5 with equal priority, A
inserted first. Save the scheduler, entity/model state and addressed stream
cursors after both tick-2 dispatches.
Use root seed 78121 and replicates 9100 through 9111 inclusive. The first
`next_u64()` from `DeterministicStream::from_seed_u64(78121, replicate)`
supplies the run seed. Address each ChaCha8 stream by the full entity handle
and the literal purpose `service` or `routing`. Positions count 32-bit
words, with two words per recorded draw. A, B and the successor have
index/generation pairs (0, 0), (1, 0) and (1, 1) respectively. All
events have priority zero.

Capture the scheduler and world using their v1 JSON formats and each active
or previously used stream as an RNG checkpoint v1. The fixture keeps the
service counts per live entity and the ordered draw records in its own
in-memory checkpoint.

- **Control:** leave both pending services unchanged.
- **Intervention:** cancel B's pending service, retire B and allocate a new
  generation in its slot. Insert a routing event for B's successor at tick 4,
  consuming one routing-purpose draw, then its service at tick 5 after A.
  Each branch resolves its entity and event handles against its own state.
- **Restore:** in each arm checkpoint after consuming all events due through
  tick 4, before the tick-5 dispatches. Preserve the actual last dispatch
  clock in the control arm, which has no event at tick 4. Restore into fresh
  in-process objects. This is not a process-crash or distributed recovery test.

## Comparators and acceptance rule

1. Independently enumerate the expected live entities and dispatch order from
   the tape: A then B at tick 5 in control; routing at tick 4 and A then the
   successor at tick 5 in intervention. A cancelled or stale-generation event
   is a failure, not a tolerated difference. The successor must start from
   its new generation's service cursor zero despite B's advanced cursor.
2. Run each arm from tick 0 with conventional entity/purpose CRN, without
   checkpoint reuse. Require exact agreement with each checkpointed arm in
   ordered dispatches, final model and entity state, and raw integer draws.
   A's second service draw must also agree across arms. Probe that changes in
   one fork leave the other fork unchanged.
3. Set only A's service cursor to word 0 at the control's second cut. Its
   tick-5 draw must repeat its tick-2 draw, with both of B's draws intact.
   In a separate full replay, give both arms the same initial global stream.
   Require the same tick-2 prefix. The inserted routing draw must consume
   the control arm's word-4 draw and shift A's tick-5 draw to word 6. Retain
   the first failed assertion for every failing replicate.

Require zero failures on the frozen event, identity and replay comparisons
and reproduce the result independently. The semantic fixture qualifies the
stated CPU workload. General model validity, empirical treatment effects
and scientific novelty require their own evidence.

## Adversarial rollback fixture

Use the same root seed and address convention with replicates 9120 through
9131 inclusive. In the same process, save a cut after the tick-2 services,
then dispatch only A at tick 5 and save a cut between the two tick-5 services.
The late trial cancels B while it is still pending at tick 5, retires its
entity generation and schedules successor routing and service at tick 5.
It also schedules successor services at ticks 6 and 7. Save the
post-cancellation cut once all four replacement events are queued, before
any of them dispatch. Save the post-replacement cut immediately after the
successor's tick-5 service. Advance through tick 6. The tick-7 service
remains pending and the retired B handle cannot despawn its successor.

Require the following outcomes for every replicate:

- The late trial dispatches A, successor routing and successor service in
  that order at tick 5. The successor's service cursor advances from word 0
  at tick 5 to word 2 at tick 6. Its routing cursor starts at word 0.
  Exactly one cancellation is recorded.
- Restoring either late-trial cut and continuing through tick 6 gives the
  same exact outcome as independently rebuilding the late trial from tick 0.
  Both restores recover the saved tick-5 clock, leave B's cancelled event
  absent, and preserve the live handle of the pending tick-7 service.
- Restoring between the two tick-5 dispatches makes B's original service the
  next event at tick 5 and resets the cancellation count to zero. The trial's
  tick-7 event and successor entity are absent. Finishing the restored
  control through tick 5 matches uninterrupted tick-zero control.
- Restoring the tick-2 cut rewinds the clock to tick 2 and permits the
  earlier intervention with successor routing at tick 4. Its outcome
  through tick 5 matches uninterrupted tick-zero intervention.

Exact outcome equality includes scheduler bytes (clock, pending queue,
insertion sequence and counters), world bytes (live entities and generations),
service counts, addressed RNG checkpoints and the ordered dispatch records
with event IDs and raw draws. Resolve
handles within the active timeline. Event counters rewind with the scheduler
and can issue the same numeric IDs on a subsequent attempt. These cases
exercise model-local rollback with independent restored state.

## Matched timing and memory comparison

Measure whether checkpoint reuse reduces elapsed time or peak resident memory
for the same branch outputs with entity/purpose-addressed CRN. The measurement
workload has a forward row (control and early intervention, two outcomes) and
a rollback row (late trial, repeat from the post-replacement cut, repeat from
the post-cancellation cut, withdrawn trial continued as control, and early
intervention, five outcomes in that order). Include the late trial and both
requested reruns in each strategy's work. The forward checkpoint path also
takes and restores the second cut in each arm as in the semantic fixture.

- **Full replay baseline.** Construct fresh state and replay from tick 0 for
  every requested outcome. Use the same intervention at the same event
  boundary, the same RNG addressing and the same horizon as the checkpoint
  strategy.
- **Checkpoint strategy.** Execute the prefix once per seed. Capture,
  retain and restore the scheduler and world v1 JSON, RNG v1 checkpoints
  and model buffers at the fixture's specified cuts. Include the original
  late trial and capture each later cut on that trial before reusing it.

Use prefix depths of 1, 256 and 4096 service rounds. Schedule one A service
followed by one B service at each tick `2r` for rounds `r = 1..depth` and
schedule the two original pending services up front. Add `2(depth - 1)` to
all original ticks after tick 2, including the evaluation horizon and the
pending tick-7 event. This gives six workload rows with the same operation
order, fields and RNG address scheme. Use synthetic inputs with root seed
78121. Use replicate IDs 9200–9207 for harness checks and reserve 9400–9463
for the measured batches. Fix the workload generator, expected ordered event
identities, source, lock, inputs and measurement command before the measured
runs. Apply the saved-clock, pending-cancellation, stale-handle and RNG
oracles to the corresponding scaled cases. Require exact outcome equality
for every seed and requested continuation before collecting resource data.

Run both modes from the same locked optimized binary on one otherwise idle
CPU host, serially, with the same allocator and target flags. Each fresh
child processes one row, with replicate IDs 9400 through 9463 in ascending
order. Reuse that exact ordered batch in every strategy, timing pair and
memory pair. Finish and consume the same canonical outcome digest for each
requested continuation. Keep only the batch digest across outcomes.

Keep one active mutable run at a time in both strategies. In the forward
checkpoint row, drop the mutable prefix after the first cut, then drop
each mutable arm at its second cut before restoring it. In the rollback
row, carry the mutable prefix into the original late trial. Drop each
finished run after extracting its output and before starting or restoring
the next run. Retain each checkpoint cut until its last use. Include
initialization, prefix replay, capture, restore, intervention, requested
reruns, final output extraction and cleanup when incurred. Verify child
output digests outside the measurement interval.

- **Elapsed time.** Use a monotonic clock from first model initialization to
  completion and cleanup of the last outcome. Collect 20 fresh-process pairs
  per row after one untimed pair. Balance the two strategy orders with a
  recorded permutation of ten pairs in each order. Use a separate diagnostic
  pass for capture and restore time.
- **Memory.** Use one untimed pair and 20 fresh-process pairs per row with
  balanced strategy order. Record peak process RSS from launch to exit. Use
  bytes from macOS `/usr/bin/time -l` or convert KiB from GNU
  `/usr/bin/time -v` to bytes. In a separate diagnostic pass, record the
  number of live cuts, encoded scheduler/world byte lengths and retained
  RNG, model and draw records. Peak RSS includes the allocator and temporary
  buffers.

Budget 60 seconds and 2 GiB peak RSS per child. Retain raw timings, peaks,
output digests, exits and first failures, including timeout and over-budget
cases. For each row and endpoint report both strategies' samples, the median
paired checkpoint-to-full-replay ratio and its 95% interval from 10,000
paired bootstrap resamples (seed 78121, 2.5th and 97.5th percentiles).
Identify incomplete pairs and the reason for each. Record the binary,
toolchain, feature flags, host, OS and run order. Keep host-specific results
and reproduce the comparison independently from the same frozen inputs. This resource comparison fixes
the set of outputs. Time to a target confidence-interval width, estimator
bias and interval coverage require separate scientific evaluation.

## Run

```bash
cargo test --locked -p kairo-ecs-bench --features engine-checkpoint \
  --test held_out_checkpoint_branching -- \
  --exact checkpoint_branches_match_full_replay_with_addressed_streams --nocapture
```

```bash
cargo test --locked -p kairo-ecs-bench --features engine-checkpoint \
  --test held_out_checkpoint_branching -- \
  --exact checkpoint_rollbacks_match_full_replay_across_same_tick_dispatch_and_cancellation --nocapture
```
