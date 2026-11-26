use std::time::Instant;

use kairo_ecs_arrow::compute_sha256;
use kairo_ecs_rng::DeterministicStream;
use kairo_ecs_types::EventId;
use serde::Serialize;

use super::{schedule_late_trial, Checkpoint, PrefixRounds, Run, ROOT_SEED};

#[derive(Serialize)]
struct CutRecord {
    action: &'static str,
    cut: &'static str,
    live_cuts: usize,
    scheduler_bytes: usize,
    world_bytes: usize,
    rng_records: usize,
    service_records: usize,
    draw_records: usize,
}

#[derive(Default, Serialize)]
struct Diagnostics {
    capture_ns: u128,
    restore_ns: u128,
    live_cuts: usize,
    cuts: Vec<CutRecord>,
}

struct CapturedCut {
    name: &'static str,
    value: Checkpoint,
}

impl Diagnostics {
    fn record_cut(&mut self, action: &'static str, cut: &CapturedCut) {
        if action == "capture" {
            self.live_cuts += 1;
        } else {
            self.live_cuts -= 1;
        }
        self.cuts.push(CutRecord {
            action,
            cut: cut.name,
            live_cuts: self.live_cuts,
            scheduler_bytes: cut.value.scheduler.len(),
            world_bytes: cut.value.world.len(),
            rng_records: cut.value.streams.len(),
            service_records: cut.value.services.len(),
            draw_records: cut.value.draws.len(),
        });
    }
}

fn capture(run: &Run, name: &'static str, diagnostics: &mut Option<Diagnostics>) -> CapturedCut {
    let started = diagnostics.as_ref().map(|_| Instant::now());
    let cut = CapturedCut {
        name,
        value: run.checkpoint(),
    };
    if let (Some(diagnostics), Some(started)) = (diagnostics, started) {
        diagnostics.capture_ns += started.elapsed().as_nanos();
        diagnostics.record_cut("capture", &cut);
    }
    cut
}

fn restore(cut: &CapturedCut, diagnostics: &mut Option<Diagnostics>) -> Run {
    let started = diagnostics.as_ref().map(|_| Instant::now());
    let run = Run::restore(&cut.value);
    if let (Some(diagnostics), Some(started)) = (diagnostics, started) {
        diagnostics.restore_ns += started.elapsed().as_nanos();
    }
    run
}

fn release(cut: CapturedCut, diagnostics: &mut Option<Diagnostics>) {
    if let Some(diagnostics) = diagnostics {
        diagnostics.record_cut("release", &cut);
    }
    drop(cut);
}

fn record(bytes: &mut Vec<u8>, value: impl Serialize) {
    serde_json::to_writer(&mut *bytes, &value).unwrap();
    bytes.push(b'\n');
}

fn outcome_digest(run: &mut Run) -> [u8; 32] {
    let mut bytes = b"track115-outcome-v1\n".to_vec();
    let next = run.scheduler.peek_next();
    assert_eq!(run.scheduler.pending_events(), usize::from(next.is_some()));
    record(
        &mut bytes,
        next.map(|event| (event.id.index, event.id.generation)),
    );
    record(&mut bytes, run.scheduler.checkpoint_json().unwrap());
    record(&mut bytes, run.world.checkpoint_json().unwrap());
    record(&mut bytes, run.streams.len());
    for ((entity, purpose), stream) in &run.streams {
        record(
            &mut bytes,
            (
                entity.index,
                entity.generation,
                purpose,
                stream.checkpoint(),
            ),
        );
    }
    record(&mut bytes, run.services.len());
    for (entity, count) in &run.services {
        record(&mut bytes, (entity.index, entity.generation, count));
    }
    record(&mut bytes, run.draws.len());
    for draw in &run.draws {
        let event = draw.event;
        record(
            &mut bytes,
            (
                event.id.index,
                event.id.generation,
                event.sequence,
                event.at.ticks(),
                event.priority,
                event.entity.map(|id| (id.index, id.generation)),
                event.kind.code(),
                draw.word,
                draw.raw,
            ),
        );
    }
    compute_sha256(&bytes)
}

fn forward_arm(
    mut run: Run,
    pending_b: EventId,
    intervention: bool,
    prefix: PrefixRounds,
    seed: u64,
    diagnostics: &mut Option<Diagnostics>,
) -> Run {
    if intervention {
        run.replace_b(pending_b, 4, prefix);
    }
    run.through(prefix.at(4), seed, None);
    let name = if intervention {
        "intervention"
    } else {
        "control"
    };
    let cut = capture(&run, name, diagnostics);
    drop(run);
    let mut run = restore(&cut, diagnostics);
    release(cut, diagnostics);
    run.through(prefix.at(5), seed, None);
    run
}

fn checkpoint_outcomes(
    rollback: bool,
    prefix: PrefixRounds,
    seed: u64,
    diagnostics: &mut Option<Diagnostics>,
    mut emit: impl FnMut(Run),
) {
    let (mut run, pending_b) = Run::initial(prefix);
    run.through(prefix.at(2), seed, None);
    let first = capture(&run, "prefix", diagnostics);

    if !rollback {
        drop(run);
        let control = restore(&first, diagnostics);
        emit(forward_arm(
            control,
            pending_b,
            false,
            prefix,
            seed,
            diagnostics,
        ));
        let intervention = restore(&first, diagnostics);
        release(first, diagnostics);
        emit(forward_arm(
            intervention,
            pending_b,
            true,
            prefix,
            seed,
            diagnostics,
        ));
        return;
    }

    run.dispatch(seed, None);
    let between_dispatches = capture(&run, "between_dispatches", diagnostics);
    schedule_late_trial(&mut run, pending_b, prefix);
    let after_cancellation = capture(&run, "after_cancellation", diagnostics);
    run.through(prefix.at(5), seed, None);
    let after_replacement = capture(&run, "after_replacement", diagnostics);
    run.through(prefix.at(6), seed, None);
    emit(run);

    for cut in [after_replacement, after_cancellation] {
        let mut run = restore(&cut, diagnostics);
        release(cut, diagnostics);
        run.through(prefix.at(6), seed, None);
        emit(run);
    }

    let mut control = restore(&between_dispatches, diagnostics);
    release(between_dispatches, diagnostics);
    control.through(prefix.at(5), seed, None);
    emit(control);

    let mut early = restore(&first, diagnostics);
    release(first, diagnostics);
    early.replace_b(pending_b, 4, prefix);
    early.through(prefix.at(5), seed, None);
    emit(early);
}

fn replay_outcomes(rollback: bool, prefix: PrefixRounds, seed: u64, mut emit: impl FnMut(Run)) {
    if rollback {
        for _ in 0..3 {
            let (mut run, pending_b) = Run::initial(prefix);
            run.through(prefix.at(2), seed, None);
            run.dispatch(seed, None);
            schedule_late_trial(&mut run, pending_b, prefix);
            run.through(prefix.at(6), seed, None);
            emit(run);
        }
    }
    emit(Run::replay(seed, prefix, false, None));
    emit(Run::replay(seed, prefix, true, None));
}

pub(crate) fn run() {
    let args: Vec<_> = std::env::args().skip(1).collect();
    let [mode, workload, depth, strategy] = args.as_slice() else {
        panic!("expected mode, workload, depth and strategy");
    };
    let (first, last) = match mode.as_str() {
        "smoke" => (9200u64, 9207u64),
        "digest" | "elapsed" | "diagnostics" => (9400, 9463),
        _ => panic!("unknown child mode"),
    };
    let rollback = match workload.as_str() {
        "forward" => false,
        "rollback" => true,
        _ => panic!("unknown workload"),
    };
    let depth: u32 = depth.parse().unwrap();
    assert!([1, 256, 4096].contains(&depth), "unknown prefix depth");
    let checkpoint = match strategy.as_str() {
        "checkpoint" => true,
        "full-replay" => false,
        _ => panic!("unknown strategy"),
    };
    let prefix = PrefixRounds(depth);
    let mut diagnostics = (mode == "diagnostics").then(Diagnostics::default);
    let mut digest = [0; 32];
    let mut outcomes = 0u64;

    let started = (mode == "elapsed").then(Instant::now);
    for replicate in first..=last {
        let seed = DeterministicStream::from_seed_u64(ROOT_SEED, replicate).next_u64();
        let emit = |mut run: Run| {
            let output = outcome_digest(&mut run);
            let mut batch = [0; 80];
            batch[..32].copy_from_slice(&digest);
            batch[32..64].copy_from_slice(&output);
            batch[64..72].copy_from_slice(&replicate.to_le_bytes());
            batch[72..].copy_from_slice(&outcomes.to_le_bytes());
            digest = compute_sha256(&batch);
            outcomes += 1;
        };
        if checkpoint {
            checkpoint_outcomes(rollback, prefix, seed, &mut diagnostics, emit);
        } else {
            replay_outcomes(rollback, prefix, seed, emit);
        }
    }
    let elapsed_ns = started.map(|clock| clock.elapsed().as_nanos());
    let digest: String = digest.iter().map(|byte| format!("{byte:02x}")).collect();
    println!(
        "{}",
        serde_json::json!({
            "mode": mode,
            "workload": workload,
            "depth": depth,
            "strategy": strategy,
            "root_seed": ROOT_SEED,
            "seed_first": first,
            "seed_last": last,
            "outcomes": outcomes,
            "digest": digest,
            "elapsed_ns": elapsed_ns,
            "diagnostics": diagnostics,
        })
    );
}
