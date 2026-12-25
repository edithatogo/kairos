# Track 76 implementation preflight

Read-only source review at `48f027002130099a90e19bcd6a3d838a8d4036a3`,
24 October 2026. This is preparation, not an accepted phase or adoption receipt.

## Dispatch gates

The specification requires accepted Track 75. At inspection, the shared primary
checkout was on `feat/track-75-serde-json-robustness`, with uncommitted Track 75
source, manifest and closeout changes. Track 76 must consume its eventual
accepted commit rather than copying that working state. The CLI also has the
unresolved `agent-track66-cli` reservation; expiration does not permit takeover.
Reconcile the active writer and reservation before claiming CLI or shared
manifest paths. No parser, fixture, dependency or registry changes were made in
this preflight. Phase 0 task 0.1 remains incomplete.

## Migration findings

- `scenario.rs::read_fields` ignores section headers and silently overwrites
  duplicate keys. `unquote` does not implement TOML escapes. Replace these
  helpers with typed TOML deserialization; retain domain validation separately.
- The shipped scenario is valid TOML but represents `expected_kind_order` as
  the string `"1,2,4,3"`. A typed `Vec<u32>` requires deliberate migration to
  `[1, 2, 4, 3]`, an explicit format/version decision and replay equivalence.
  Do not introduce a permanent string-list compatibility parser by default.
- Existing parser tests use unquoted string/path values and bare comma lists
  that are not valid TOML. Migrate valid fixtures and retain explicit rejection
  tests for the old malformed syntax; merely updating expected outputs is not
  parity evidence.
- The shipped seed manifest contains a real `[streams]` table with arrival,
  service and resource stream assignments. The existing loader flattens and
  ignores those assignments. A new typed reader must explicitly represent and
  validate their treatment; neither silently discard them nor start changing
  RNG stream policy as a parsing side effect.
- Keep exact unsigned seed values, replication/event bounds, schema checks,
  scenario/seed consistency and fixture-reference checks. Qualify the candidate
  TOML implementation's integer range with `u64::MAX`; do not pass seeds through
  floats or narrow them to signed integers without a reviewed contract decision.
- CLI documentation, scenario replay documentation and trust/validation notes
  refer to the shipped scenario and seed files. Include those consumers in the
  migration inventory before changing the file format.

## Required qualification after gates resolve

Freeze the TOML release/features and baseline costs, then establish independent
fixtures for sections, comments, Unicode/escapes, arrays, duplicates, malformed
tokens, missing/unknown fields, integer bounds and bounded file reads. Use the
qualified local Python 3.15.1 `tomllib` as an independent syntax/value oracle,
alongside Rust tests. Run the real shipped CLI replay before and after migration
and compare effective configuration, event order and summary hash. Test the
seed-stream table explicitly. Preserve all numerical/RNG decisions.

The unchanged merged Track 74 CLI/debug baseline was previously verified in this
isolated worktree: `cargo test --locked -p kairo-ecs-cli -p kairo-ecs-debug`, exit
0, 46 tests passed. This is baseline evidence only, not TOML adoption proof.
Raw local log: `target/track75-baseline.log`. Python interpreter was verified by
`.venv/bin/python scripts/python_runtime.py` as 3.15.1. No hosted or downstream
acceptance is claimed.
