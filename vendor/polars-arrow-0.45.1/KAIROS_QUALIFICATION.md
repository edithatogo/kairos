# Local qualification candidate, 29 October 2026

This candidate is not accepted for release or downstream packaging. The two
local crates originate from crates.io Polars 0.45.1 archives with SHA-256:

- polars-arrow: d1fd3c64d50b7f5f328e1566cab9979d4bc1ba2ff22114b301ed2ee0e518dbca
- polars-parquet: 20237f232b1a74b1fae6b5c9bea8c440f2e5d3b5506601b038f0a7a34b84b710

Their upstream licence files and sources are preserved. The only change to
upstream files is the zstd dependency requirement in each normalized Cargo.toml,
from 0.13 to 0.14.3. Both Arrow IPC and Parquet paths resolve zstd-safe 8.2.0.
This workspace-root patch is not propagated to consumers of a published crate.
A clean downstream package and source closure, independent interoperability,
security review and hosted acceptance remain mandatory before promotion.

At base 534c9bd on Rust 1.99.1 (macOS ARM64), the final locked graph passed
29 tests in track70_phase1_native_tables, track70_phase3_durability,
track70_phase3_durable_publication and track94_phase1_tempfile_verification.
The local commands were cargo test --locked --offline with polars-native,
cargo audit --no-fetch --no-yanked, and cargo deny --offline check advisories
licenses sources; all exited zero. The audit did not check yanked packages.
Artifacts: /Volumes/PortableSSD/codex-builds/kairos-zstd-qualification-20261029.
Cargo package --allow-dirty --offline --no-verify -p kairo-ecs-arrow exited 101
because kairo-ecs-types was unavailable in the local registry. The package list
also omitted the workspace vendor paths. No successful clean package is claimed.
