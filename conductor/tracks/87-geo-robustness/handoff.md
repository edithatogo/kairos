# Handoff: geo Geometry and Route-Position Primitives

Updated: 2026-10-25.

## Summary

Track 87 qualifies and adopts `geo = { version = "0.33.1", default-features = false }` in `crates/kairo-ecs-abm` for spatial geometry and continuous route interpolation. It introduces `GeoCoordinate` (WGS84 degrees validation, geodesic and spherical Haversine distances and bearings), `ProjectedCoordinate` (2D Cartesian planar meters), `CoordinateSystem` declarations, `LocalTangentPlaneProjection` (millimetric forward and inverse unprojection), `GeoRoute` and `ProjectedRoute` (cumulative path distances and continuous position interpolation with zero-length segment resilience, endpoint clamping, and negative distance validation), and seamless integration with `SpatialTopology` waypoints.

## Follow-up issues

Downstream CareOps and KairoECS ABM spatial simulation tracks (e.g. Track 86 `rstar` spatial indexing, agent continuous movement systems) consume `GeoCoordinate` and `GeoRoute` primitives directly from `kairo_ecs_abm`.

## Integration notes

Spatial geometry primitives are isolated within `crates/kairo-ecs-abm::geometry`. Geodesic calculations use pure Rust `geographiclib-rs` and `geo-types`, omitting heavy C dependencies (e.g. PROJ/GDAL). Spatial routes operate purely geometrically and never schedule discrete-event simulation events in the DES kernel.

## Phase closeout evidence

- Conductor review: Passed (`$conductor-review` in `review-report.md`).
- Accepted fixes: No outstanding findings; 3 findings documented and resolved in review report (`accepted fixes` verified).
- Validation commands:
  - `cargo test -p kairo-ecs-abm` (8/8 new independent oracles pass, 38/38 total tests pass)
  - `cargo test --workspace` (all workspace tests pass)
  - `cargo clippy --workspace --all-targets --all-features -- -D warnings` (clean)
  - `cargo fmt --all --check` (clean)
  - `cargo deny check advisories sources licenses bans` (advisories ok, bans ok, licenses ok, sources ok)
  - `cargo audit` (0 vulnerabilities found)
  - `pwsh -NoProfile -File scripts/validate_conductor_phase_gates.ps1` (pass)
  - `pwsh -NoProfile -ExecutionPolicy Bypass -File scripts/validate_conductor_dag.ps1` (pass)
  - `pwsh -NoProfile -File scripts/validate_conductor_artifacts.ps1` (pass)
- Closeout ledger: commit SHA `2ba66af34986be85caa8636cf470b066ec823d1f` recorded upon slice creation.
- Pushed ref: pushed ref `origin/feat/track-87-geo-primitives`.
- Git closeout verification: `pwsh scripts/validate_conductor_git_closeout.ps1 -RequireCleanWorkingTree`.
- Next-phase decision: Track 87 is Done; next-phase decision advances to Track 86 (`rstar spatial indexing evaluation`) / Track 79 (`zip archive format reader/writer adoption`).

## Files changed

- `crates/kairo-ecs-abm/Cargo.toml`
- `crates/kairo-ecs-abm/src/lib.rs`
- `crates/kairo-ecs-abm/src/geometry.rs`
- `crates/kairo-ecs-abm/tests/geo_geometry_oracles.rs`
- `Cargo.lock`
- `conductor/tracks/87-geo-robustness/spec.md`
- `conductor/tracks/87-geo-robustness/plan.md`
- `conductor/tracks/87-geo-robustness/metadata.json`
- `conductor/tracks/87-geo-robustness/handoff.md`
- `conductor/tracks/87-geo-robustness/review-report.md`
- `conductor/tracks/87-geo-robustness/adr-api-compatibility-and-redteam.md`
- `conductor/tracks/87-geo-robustness/evidence/phase0-qualification.md`
- `conductor/tracks.yaml`
- `conductor/tracks.md`
- `conductor/phase-closeout.yaml`
- `CHANGELOG.md`

## Contracts consumed

- `conductor/tracks/87-geo-robustness/spec.md`
- `conductor/dependency-value-policy.md`
- `conductor/dependency-sequencing.md`
- `geo` 0.33.1 algorithms (`Haversine`, `Geodesic`, `InterpolatePoint`, `Euclidean`, `Point`)

## Contracts changed

- `crates/kairo-ecs-abm`: Exported `geometry` module and types `GeoCoordinate`, `ProjectedCoordinate`, `CoordinateSystem`, `LocalTangentPlaneProjection`, `GeoRoute`, `ProjectedRoute`, `GeometryError`.

## Tests added

- `crates/kairo-ecs-abm/tests/geo_geometry_oracles.rs`:
  - `test_coordinate_validation_and_bounds`
  - `test_coordinate_ordering_and_gis_point_conversion`
  - `test_geodesic_and_haversine_benchmarks`
  - `test_local_tangent_plane_projection_roundtrip`
  - `test_geo_route_distances_and_segments`
  - `test_geo_route_interpolation_and_monotonicity`
  - `test_projected_planar_route_and_interpolation`
  - `test_spatial_topology_with_geocoordinate_waypoints`

## Known risks

No remaining risks. Zero unvetted dependencies; clean cargo deny and audit; GIS ordering and route interpolation invariants verified.

## Maintenance qualification — 19 December 2026

For [repository-standards#57](https://github.com/edithatogo/repository-standards/issues/57),
retain the existing geometry consumer and move its dependency to
`geo = { version = "0.34.0", default-features = false }`. The supported upstream
transition removes the duplicated `rstar 0.12.2` / `heapless 0.8.0` closure and
retains the consumed `geo-types 0.7` public point interface. The existing
coordinate, distance, bearing and route-interpolation implementation is unchanged.
This is maintenance of the accepted adoption; historical phase evidence and
other frozen lockfiles are unchanged.

Cargo 1.99.1 generated both the root and active standalone cohort lockfiles.
They resolve `geo 0.34.0`, `geo-types 0.7.21`, only `rstar 0.14.0` and only
`heapless 0.9.4`; the Geo feature set is empty in both resolved feature graphs.
The active cohort also receives the already qualified PR #526 versions:
`serde`, `serde_core`, `serde_derive` 1.0.230, `serde_json` 1.0.157 and
`pin-project-lite` 0.2.19. No lockfile was edited by hand. Root package count
changes from 604 to 602; cohort count changes from 417 to 415.

The Geo update also advances its `i_float`, `i_key_sort`, `i_overlay`, `i_shape`
and `i_tree` dependencies. Cargo reselected 13 existing root dependency edges
to the already present `windows-sys 0.61.2`; their parent package versions and
checksums did not change. Independent review checked every parent version's
published dependency range and found each selection permitted. These edges
still require the existing hosted Windows qualification.

The added antipodal oracle checks finite distance, a half-circumference bound
and forward/reverse symmetry. Its four cases include the
[upstream rounding regression](https://github.com/georust/geo/compare/geo-0.33.1...geo-0.34.0)
whose inverse-sine input can exceed one, expressed in Kairos latitude/longitude
order. It checks the public consumer behavior without changing production math.

Actual local qualification used verified Rust/Cargo 1.99.1, Python 3.15.2 and
the checksum-verified matching rustfmt component in isolated
`kairos-geospatial57`, based on `32e8eb004722f12108a1d95644f525f6f9c91520`:

- `cargo test --locked -p kairo-ecs-abm --test geo_geometry_oracles --test rstar_spatial_index_oracles --test petgraph_routing_oracles`: 33 passed, none ignored or filtered. The 9 Geo tests passed again after adding the upstream regression pair.
- `cargo tree --locked -p kairo-ecs-abm --edges features` and the equivalent standalone cohort graph: the versions/features above are resolved in both consumers.
- `cargo test --locked --manifest-path tests/fixtures/cohort-consumer/Cargo.toml`: 5 behavioral and 2 IPC tests passed, none ignored or filtered.
- `cargo run --locked --manifest-path tests/fixtures/cohort-consumer/Cargo.toml`: the real cohort executable passed its buffer/stream consumer assertions.
- `rustfmt --check --edition 2021 crates/kairo-ecs-abm/tests/geo_geometry_oracles.rs`: passed with the matching 1.99.1 component.

Commands, cwd, source/input hashes, exit statuses and raw logs are retained in
ignored `artifacts/issue57-geo/qualification-receipts.json`, alongside original
Cargo update receipts, both feature graphs and `lock-delta.json`. Final lock
SHA-256 values are `c0cf316d8425e6ea09d7b79f88a9c79320658683810a19d693337a86685ddc46`
(root) and `e3e32be4663ae00f0b013c321098f13ab548bd746a3a7c650e1e46cb8a69b719`
(active cohort). Locked tests and execution left both unchanged.

Fresh full workspace CI, native dependency-policy scans, coverage, Windows
qualification and required protected contexts remain integration gates on the
resulting head. Local cargo-deny/audit were not installed or claimed as passing.
The historical clean-audit statement above applies to its original accepted
revision; this maintenance note makes no new clean-audit, release or downstream
application acceptance claim.
