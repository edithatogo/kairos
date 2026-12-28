# KairoECS Tracks Index

**Current capability qualification:** use [the capability register](capabilities.md), [Rust-only policy](native-only-policy.md) and [release gates](release-gates.md). Historical Done labels describe accepted slices at their recorded source; they do not establish current scientific correctness, complete language support or release readiness. Tracks 109–115 coordinate the 7 November 2026 programme.

This file is the human-readable Conductor status index. Keep it in lockstep with `conductor/tracks.yaml`, which is the authoritative machine-readable source for status, ownership, dependencies, paths, and gates.

| Track | Name | Status | Primary subagent | Artifact |
|---:|---|---|---|---|
| 00 | Project Foundation, Governance & Naming | Done | `foundation-agent` | See `conductor/tracks/00-*/spec.md` |
| 01 | The Heart: kairo-ecs-core & kairo-ecs-state | Done | `core-scheduler-agent + ecs-agent + contracts-agent` | See `conductor/tracks/01-*/spec.md` |
| 02 | The Bridge: kairo-ecs-ffi, UniFFI & Diplomat | Done | `ffi-agent + uniffi-agent + diplomat-agent` | See `conductor/tracks/02-*/spec.md` |
| 03 | The Flow: DES Trajectory API & ABM Behavior API | Done | `des-api-agent + abm-api-agent` | See `conductor/tracks/03-*/spec.md` |
| 04 | The Analyst: kairo-ecs-arrow | Done | `arrow-agent` | See `conductor/tracks/04-*/spec.md` |
| 05 | The Window: kairo-ecs-viz | Done | `viz-agent` | See `conductor/tracks/05-*/spec.md` |
| 06 | Python Binding 3.10-3.14 | Done | `python-agent` | See `conductor/tracks/06-*/spec.md` |
| 07 | R Binding | Done | `r-agent` | See `conductor/tracks/07-*/spec.md` |
| 08 | Julia Binding | Done | `julia-agent` | See `conductor/tracks/08-*/spec.md` |
| 09 | TypeScript/Wasm Binding | Done | `typescript-agent` | See `conductor/tracks/09-*/spec.md` |
| 10 | C# Binding .NET 10-11 | Done | `csharp-agent` | See `conductor/tracks/10-*/spec.md` |
| 11 | Go Binding | Done | `go-agent` | See `conductor/tracks/11-*/spec.md` |
| 12 | Conformance, Testing & Benchmarks | Done | `conformance-agent + performance-agent` | See `conductor/tracks/12-*/spec.md` |
| 13 | CI/CD, Code Quality & Supply Chain | Done | `ci-agent + security-agent` | See `conductor/tracks/13-*/spec.md` |
| 14 | Documentation Site & Education | Done | `docs-agent` | See `conductor/tracks/14-*/spec.md` |
| 15 | Packaging, Publishing & Delivery | Done | `release-agent` | See `conductor/tracks/15-*/spec.md` |
| 16 | Release Governance & Maintenance | Done | `release-agent + governance-agent` | See `conductor/tracks/16-*/spec.md` |
| 17 | Community Adoption, Education & Ecosystem | Done | `community-agent` | See `conductor/tracks/17-*/spec.md` |
| 18 | Comparative Benchmarks & Reproducibility | Done | `benchmark-agent` | See `conductor/tracks/18-*/spec.md` |
| 19 | Research Software, Citation & Archival | Done | `research-agent` | See `conductor/tracks/19-*/spec.md` |
| 20 | OpenSSF, Supply Chain Trust & Institutional Readiness | Done | `security-agent` | See `conductor/tracks/20-*/spec.md` |
| 21 | Verification, Validation & Uncertainty | Done | `vv-uq-agent` | See `conductor/tracks/21-*/spec.md` |
| 22 | Experiment Runner & Scenario Management | Done | `experiment-agent` | See `conductor/tracks/22-*/spec.md` |
| 23 | Domain Starter Kits & Model Zoo | Done | `model-zoo-agent` | See `conductor/tracks/23-*/spec.md` |
| 24 | Playground, Demos & Visualization UX | Done | `playground-agent` | See `conductor/tracks/24-*/spec.md` |
| 25 | API Design Review & Compatibility Governance | Done | `api-governance-agent` | See `conductor/tracks/25-*/spec.md` |
| 26 | Interoperability Standards Review | Done | `interop-agent` | See `conductor/tracks/26-*/spec.md` |
| 27 | Developer Experience & Reproducible Environments | Done | `dx-agent` | See `conductor/tracks/27-*/spec.md` |
| 28 | Red Team & Devil's Advocate Review | Done | `redteam-agent` | See `conductor/tracks/28-*/spec.md` |
| 29 | Wave Manager & Execution Gatekeeper | Done | `wave-manager-agent` | See `conductor/tracks/29-*/spec.md` |
| 30 | Toolchain & Version Support Matrix | Done | `toolchain-agent` | See `conductor/tracks/30-*/spec.md` |
| 31 | Performance Regression Guard | Done | `perf-regression-agent` | See `conductor/tracks/31-*/spec.md` |
| 32 | GPU Compute Acceleration | Done | `gpu-compute-agent` | See `conductor/tracks/32-*/spec.md` |
| 33 | WebGPU Compute for Browser | Done | `webgpu-agent` | See `conductor/tracks/33-*/spec.md` |
| 34 | PDES & Parallel Execution | Done | `pdes-agent` | See `conductor/tracks/34-*/spec.md` |
| 35 | Distributed Simulation (MPI/gRPC) | Done | `distributed-agent` | See `conductor/tracks/35-*/spec.md` |
| 36 | Streaming & Real-Time Processing | Done | `streaming-agent` | [In-memory stream and pacing checks](tracks/36-streaming-real-time-processing/test-matrix.md); network adapters unavailable |
| 37 | ML/AI Integration & Inference | Done | `ml-integration-agent` | See `conductor/tracks/37-*/spec.md` |
| 38 | FMI/FMU & Digital Twin Bridge | Done | `fmi-agent` | See `conductor/tracks/38-*/spec.md` |
| 39 | Cloud/HPC Batch Runners | Done | `cloud-agent` | See `conductor/tracks/39-*/spec.md` |
| 40 | Time-Travel Debugging & Interactive Stepping | Done | `timetravel-agent` | See `conductor/tracks/40-*/spec.md` |
| 41 | Documentation Platform, Quality Gates & Learning Coverage | Done | `docs-agent + ci-agent + community-agent` | See `conductor/tracks/41-*/spec.md` |
| 42 | Package Registry Publication & Provenance | Done | `publication-agent + release-agent + binding agents` | Archived repo-side guarded publication/provenance gate; live registry publication remains release-gated. |
| 43 | Cloud/HPC Registry Publication & Runtime Acceptance | Done | `hpc-registry-agent + cloud-agent + release-agent` | See `conductor/tracks/43-*/spec.md` |
| 44 | Code and Repository Health >= 9.5 | Done | `health-agent + ci-agent + security-agent + release-agent` | See `conductor/tracks/44-*/spec.md` |
| 45 | Astro/Starlight Docs Platform and Polyglot Experience | Done | `docs-platform-agent + docs-agent + ci-agent` | See `conductor/tracks/45-*/spec.md` |
| 46 | HPC Parity Charter, Baselines & Evidence Gates | Done | `benchmark-agent + interop-agent + redteam-agent + wave-manager-agent` | See `conductor/tracks/46-*/spec.md` |
| 47 | PDES Conservative Lookahead Production Runtime | Done | `pdes-agent + performance-agent` | See `conductor/tracks/47-*/spec.md` |
| 48 | Time Warp Optimistic Rollback Runtime | Done | `pdes-agent + timetravel-agent + ecs-agent` | CAP48 sixteen-case baseline plus reviewed208-test amendment and fresh Track49 native acceptance; source5026d926 hosted green. |
| 49 | Distributed MPI/gRPC State Synchronization | Done | `distributed-agent + pdes-agent` | Actual MPI2/4 six cases and Mac/Colab three cases accepted; see native-runtime-qualification-20261103.md. NAS/cluster/scaling remain unqualified. |
| 50 | NUMA Topology, Affinity & HPC Memory Lifecycle | In Progress | `core-scheduler-agent + ecs-agent + ffi-agent` | [Native topology, allocation and C Data evidence](tracks/50-numa-topology-affinity-memory-lifecycle/handoff.md#reviewed-native-implementation--25-november-2026). Multi-node placement remains open. |
| 51 | Parallel I/O, Arrow Record Batches & Checkpoint Export | Done | `arrow-agent + cloud-agent + performance-agent` | [Archived evidence](archive/51-parallel-io-arrow-checkpoint-export/handoff.md) |
| 52 | Native GPU Acceleration with Persistent Device Memory | In Progress | `gpu-compute-agent + performance-agent` | See `conductor/tracks/52-*/spec.md` |
| 53 | FMI 2/3 Co-Simulation Master Runtime | Done | `fmi-agent + ffi-agent + interop-agent` | See `conductor/tracks/53-*/spec.md` |
| 54 | Slurm, Container & Cloud HPC Runtime Acceptance | Done | `cloud-agent + distributed-agent + gpu-compute-agent + release-agent` | See `conductor/tracks/54-*/spec.md` |
| 55 | End-to-End Weak/Strong Scaling Certification | In Progress | `performance-agent + benchmark-agent + cloud-agent + release-agent` | See `conductor/tracks/55-*/spec.md` |
| 56 | Game Theory Ontology Wave Charter and Evidence Gates | Done | `ontology-agent + game-theory-agent + wave-manager-agent` | See `conductor/tracks/56-*/spec.md` |
| 57 | Open Game Theory Ontology Subrepo and Schema Ingestion | Done | `ontology-agent + rust-agent` | See `conductor/tracks/57-*/spec.md` |
| 58 | Ontology-to-Rust Component Code Generation | Done | `ontology-agent + ecs-agent + api-governance-agent` | See `conductor/tracks/58-*/spec.md` |
| 59 | Feature-Gated Graph Relations ECS Module | Done | `ecs-agent + core-scheduler-agent + conformance-agent` | See `conductor/tracks/59-*/spec.md` |
| 60 | Normal-Form Multi-Game Runtime and Solvers | Done | `game-theory-agent + ecs-agent + performance-agent` | See `conductor/tracks/60-*/spec.md` |
| 61 | Extensive-Form Graph-ECS Runtime and Certification | Done | `game-theory-agent + ecs-agent + benchmark-agent + redteam-agent` | See `conductor/tracks/61-*/spec.md` |
| 62 | Official Apache Arrow, Parquet & Zero-Copy C Data Interface Spine | Done | `arrow-agent + ffi-agent + interop-agent` | See `conductor/tracks/62-*/spec.md` |
| 63 | Native Polyglot Bindings (PyO3/Maturin, Wasm-Bindgen, Extendr & C ABI) | Done | `python-agent + typescript-agent + r-agent + julia-agent + csharp-agent + go-agent + ffi-agent` | See `conductor/tracks/63-*/spec.md` |
| 64 | Archetype/SoA ECS Storage, Full DES Process/Resource Kernel & ABM Spatial Topologies | Done | `ecs-agent + des-api-agent + abm-api-agent + core-scheduler-agent` | See `conductor/tracks/64-*/spec.md` |
| 65 | Vectorized Multi-World RL (VecEnv), PettingZoo Bridge & Advanced Game Theory Solvers | Done | `game-theory-agent + ml-integration-agent + performance-agent` | See `conductor/tracks/65-*/spec.md` |
| 66 | Parallel Ensemble Sweeps (Sobol/CRN), SBI Calibration & Copy-on-Write Wasm Studio | Done | `vv-uq-agent + experiment-agent + timetravel-agent + playground-agent` | See `conductor/tracks/66-*/spec.md` |
| 67 | Linked Entity Hierarchies, Dynamic Spawning & Cascaded Lifecycles | Done | `ecs-agent + abm-api-agent + contracts-agent` | See `conductor/tracks/67-*/spec.md` |
| 68 | Inter-Unit Boundary Channels & Asynchronous Handover Sinks | Done | `des-api-agent + contracts-agent + streaming-agent` | See `conductor/tracks/68-*/spec.md` |
| 69 | Stochastic Competing Risks & Non-Markovian Hazard Engine | Done | `des-api-agent + vv-uq-agent + core-scheduler-agent` | See `conductor/tracks/69-*/spec.md` |

| 70 | Polars-Native Data Processing and Standard Interchange | Done | `arrow-agent + ffi-agent + conformance-agent` | See `conductor/tracks/70-*/spec.md` |
| 71 | rand deterministic RNG adoption | Done | `rng-agent + conformance-agent` | See `conductor/tracks/71-*/spec.md` |
| 72 | rand_distr statistical sampling adoption | Done | `rng-agent + vv-uq-agent + des-api-agent` | See `conductor/tracks/72-*/spec.md` |
| 73 | petgraph spatial topology and routing adoption | Done | `abm-api-agent + contracts-agent` | See `conductor/tracks/73-*/spec.md` |
| 74 | Serde typed control contracts | Done | `contracts-agent` | See `conductor/tracks/74-*/spec.md` |
| 75 | serde_json metadata and control encoding | Done | `contracts-agent` | See `conductor/tracks/75-*/spec.md` |
| 76 | toml scenario configuration parsing | Done | `contracts-agent` | See `conductor/tracks/76-*/spec.md` |
| 77 | Clap CLI consolidation | Done | `contracts-agent` | See `conductor/tracks/77-*/spec.md` |
| 78 | Rayon bounded independent-work execution | Done | `experiment-agent` | See `conductor/tracks/78-*/spec.md` |
| 79 | zip FMU archive replacement | Done | `fmi-agent` | See `conductor/tracks/79-*/spec.md` |
| 80 | quick-xml FMU metadata replacement | Done | `fmi-agent` | See `conductor/tracks/80-*/spec.md` |
| 81 | Prost distributed envelope encoding | Done | `distributed-agent` | See `conductor/tracks/81-*/spec.md` |
| 82 | Tokio bounded transport runtime | Done | `distributed-agent` | See `conductor/tracks/82-*/spec.md` |
| 83 | Tonic interoperable RPC transport | Done | `distributed-agent` | See `conductor/tracks/83-*/spec.md` |
| 84 | hecs ECS storage qualification | Done | `ecs-agent` | See `conductor/tracks/84-*/spec.md` |
| 85 | Clarabel convex solver qualification | Done | `vv-uq-agent` | See `conductor/tracks/85-*/spec.md` |
| 86 | rstar continuous spatial index qualification | Done | `abm-api-agent` | See `conductor/tracks/86-*/spec.md` |
| 87 | geo geometry and route-position primitives | Done | `abm-api-agent` | See `conductor/tracks/87-*/spec.md` |
| 88 | rsmpi native MPI qualification | Done | `distributed-agent` | See `conductor/tracks/88-*/spec.md` |
| 89 | Tract inference qualification | Done | `ml-integration-agent` | See `conductor/tracks/89-*/spec.md` |
| 90 | Argmin calibration optimiser qualification | Deferred | `vv-uq-agent` | See `conductor/tracks/90-*/spec.md` |
| 91 | rust-fmi adapter qualification | Done | `fmi-agent` | See `conductor/tracks/91-*/spec.md` |
| 92 | Sobol sequence qualification | Done | `experiment-agent` | [Declined dependency and qualified successor](tracks/92-sobol-burley-robustness/handoff.md#evaluation-closeout--23-november-2026) |
| 93 | sha2 robustness | Done | `arrow-agent` | See `conductor/tracks/93-*/spec.md` |
| 94 | tempfile robustness | Done | `arrow-agent` | See `conductor/tracks/94-*/spec.md` |
| 95 | thiserror robustness | Done | `contracts-agent` | See `conductor/tracks/95-*/spec.md` |
| 96 | proptest robustness | Done | `conformance-agent` | See `conductor/tracks/96-*/spec.md` |
| 97 | tracing qualification | Deferred | `contracts-agent` | See `conductor/tracks/97-*/spec.md` |
| 98 | loom qualification | Deferred | `conformance-agent` | See `conductor/tracks/98-*/spec.md` |
| 99 | proptest-state-machine qualification | Done | `conformance-agent` | See `conductor/tracks/99-*/spec.md` |
| 100 | tracing-subscriber qualification | Deferred | `contracts-agent` | See `conductor/tracks/100-*/spec.md` |
| 101 | criterion existing-tooling | Done | `benchmark-agent` | See `conductor/tracks/101-*/spec.md` |
| 102 | ode_solvers conditional | Deferred | `vv-uq-agent` | See `conductor/tracks/102-*/spec.md` |
| 103 | tungstenite conditional | Deferred | `streaming-agent` | See `conductor/tracks/103-*/spec.md` |
| 104 | tokio-tungstenite conditional | Deferred | `streaming-agent` | See `conductor/tracks/104-*/spec.md` |
| 105 | Python 3.15 Runtime Migration and Qualification | In Progress | `python-agent + ci-agent + dx-agent` | See `conductor/tracks/105-*/spec.md` |
| 106 | Scheduler Preview API Compatibility | Done | `core-api-agent + conformance-agent + api-governance-agent` | See [archived record](archive/106-scheduler-preview-compatibility/index.md) |
| 107 | CareOps staged allocation flow compatibility | Done | `des-api-agent + conformance-agent + api-governance-agent` | See `conductor/tracks/107-*/spec.md` |
| 108 | Scientific ecosystem alignment | Done | `api-governance-agent` | [Installed candidate evidence](tracks/108-scientific-ecosystem-alignment/handoff.md#installed-consumer-qualification--23-november-2026) |
| 109 | Rust-only runtime and native binding enforcement | In Progress | `ffi-agent + api-governance-agent` | [Plan](tracks/109-rust-only-runtime/plan.md) |
| 110 | Scientific method and advanced capability completion | In Progress | `vv-uq-agent + game-theory-agent + ml-integration-agent` | Bounded method and native qualification recorded. [Remaining phases](tracks/110-scientific-method-completion/plan.md) |
| 111 | Measured performance and parallel execution improvement | Done | `performance-agent + pdes-agent` | [Archived evidence](archive/111-measured-performance/handoff.md) |
| 112 | Capability evidence and claim automation | Done | `conformance-agent + docs-agent + ci-agent` | Phases 0–2 accepted. [Published evidence](tracks/112-evidence-and-claim-automation/handoff.md#phase-closeout-evidence) |
| 113 | Beta and stable release qualification | In Progress | `release-agent + api-governance-agent + security-agent` | [Installed candidate](tracks/113-beta-and-stable-release/handoff.md#native-core-v1-candidate--23-november-2026) |
| 114 | Maintained dependencies and independent consumer contracts | Done | `api-governance-agent + core-scheduler-agent` | [Verified consumer contracts and optional Paignia handoff](tracks/114-dependency-and-consumer-contracts/handoff.md#consumer-contract-closeout--25-november-2026) |
| 115 | Frontier research experiments and reproducible evidence | In Progress | `research-agent + vv-uq-agent + performance-agent` | [Plan](tracks/115-frontier-experiments/plan.md) |
| 116 | Cohort and spatial tobacco/vaping microsimulation contracts for tobac | In Progress | `des-api-agent + abm-api-agent + vv-uq-agent` | Provider accepted and local Tobac install passed. [Signed receiving inventory pending](tracks/116-tobac-cohort-microsimulation-contracts/handoff.md#signed-inventory-renewal--25-november-2026) |

## Track status vocabulary

```text
Planned -> Spec Approved -> In Progress -> In Review -> Blocked -> Done -> Deferred -> Cancelled
```

Machine-readable track metadata is maintained in `conductor/tracks.yaml`.

## Release criticality

- Tracks 00, 01, 02, 12, 13, 14, 15, 16, 20, 25, 28, 29, and 30 are release-gating for any public release.
- Track 31 is quality-improving but not release-gating.
- Tracks 42, 43, and 44 are release-gating for any production registry publication.
- Track 45 is release-gating for docs-platform publication claims and public docs release notes.
- Tracks 06 and 09 are recommended v0.1/v0.2 public binding priorities.
- Tracks 07, 08, 10, and 11 can remain preview until C ABI and Arrow schema stability are proven.
- Track 05 must remain optional and non-blocking for headless releases.
- GitHub automation, dependency review, scorecard, SBOM, and release workflows already exist under `.github/`; registry publication manifests are now owned by Track 42, cloud/HPC publication manifests by Track 43, and production publication by the Track 44 health gate.
- Tracks 34, 35, and 38 are release-critical for distributed simulation, FMI digital-twin, and PDES infrastructure.
- Tracks 32, 33, 36, 37, 39, 40, and 41 are non-release-critical (enhancement only).
- Tracks 46-55 are release-gating for any production HPC parity claim. They do not mark existing scaffold tracks complete; they define the live-proof layer for PDES, Time Warp, MPI/gRPC, NUMA, parallel I/O, GPU, FMI, Slurm/cloud runtime acceptance, and weak/strong scaling certification.
- Tracks 56-61 are release-gating for any public open-game-theory ontology, graph-relational ECS, or multi-game solver claim. They require task-level commits, phase review/push closeouts, and GitHub Actions review before any track can move beyond `In Review`.
- Tracks 62-66 define Wave 9 (Native Spine, Ergonomics & Bleeding-Edge Competitor Parity): official Apache Arrow/Parquet/FFI zero-copy integration, compiled native polyglot extensions (`PyO3`, `wasm-bindgen`, C ABI), SoA ECS + SimPy-grade DES resources + Agents.jl-grade ABM spatial topologies, vectorized MARL (`VecEnv`) + CFR+/Mixed-Nash game solvers, and Sobol/CRN ensemble calibration + CoW Wasm time-travel studio.

## Historical conditional Track49 entry — 4 October2026

Historical snapshot, superseded by the3November2026 accepted source/native packet; the expired conditional gate is not reused. The human sole maintainer explicitly approved Track49 production scheduling after scope clarification. See conductor/tracks/29-wave-manager-execution-gatekeeper/adr-track49-phase-entry-20261004.md. Dispatch remains conditional on normal PR199 merge, exact-head gates/security evidence, accepted local/interface proof and a separately reviewed reserved transport packet. Track48 remains In Progress; dependencies, full distributed acceptance and release gates are unchanged. The raw Track49 gate result is preserved, not rewritten as a pass.

---
- [x] **Track 70: Polars-native data processing and standard interchange** — Completed. [Track](tracks/70-polars-native-data-processing/index.md). CareOps follows accepted upstream delivery.

---
- [x] **Track: rand deterministic RNG adoption** — Complete; Phase 0, 1, and 2 accepted. [Track](tracks/71-rand-deterministic-rng/index.md).

---
- [x] **Track: rand_distr statistical sampling adoption** — Complete; Phase 0, 1, and 2 accepted. [Track](tracks/72-rand-distr-sampling/index.md).

---
- [x] **Track: petgraph spatial topology and routing adoption** — Complete; Phase 0, 1, and 2 accepted. [Track](tracks/73-petgraph-spatial-routing/index.md).

---
- [x] **Track 74: Serde typed control contracts** — Completed; typed Serde DTO contracts implemented for CLI control manifests and debug traces; Phase 0–2 accepted. [Track](tracks/74-serde-robustness/index.md).

---
- [x] **Track 75: serde_json metadata and control encoding** — Completed; adopted serde_json 1.0.154 for typed control contracts and JSON lines debug trace streams; Phase 0–2 accepted. [Track](tracks/75-serde-json-robustness/index.md).

---
- [x] **Track 76: toml scenario configuration parsing** — Completed; adopted toml 0.8.23 for robust scenario and seed manifest parsing in kairo-ecs-cli; Phase 0–2 accepted. [Track](tracks/76-toml-robustness/index.md).

---
- [x] **Track 77: Clap CLI consolidation** — Completed; consolidated CLI argument parsing in kairo-ecs-cli with Clap 4.5.61 derive subcommands; Phase 0–2 accepted. [Track](tracks/77-clap-robustness/index.md).

---
- [x] **Track 78: Rayon bounded independent-work execution** — Completed; adopted Rayon 1.12 with bounded work-stealing thread pools for parameter sweeps, Sobol analysis, and calibration; Phase 0–2 accepted. [Track](tracks/78-rayon-robustness/index.md).

---
- [x] **Track 79: zip FMU archive replacement** — Completed; adopted `zip` 9.1.0 and pure-Rust `flate2` 1.1.10 (`rust_backend`); implemented secure extraction, decompression bomb budgets, atomic failure cleanup, and deterministic export packaging; Phase 0–2 accepted. [Track](tracks/79-zip-robustness/index.md).

---
- [x] **Track 80: quick-xml FMU metadata replacement** — Done; subsystem; value gate closed (adopted). [Track](tracks/80-quick-xml-robustness/index.md).

---
- [x] **Track 81: Prost distributed envelope encoding** — Done; conditional; value gate closed (adopted). [Track](tracks/81-prost-robustness/index.md).

---
- [x] **Track 82: Tokio bounded transport runtime** — Done; conditional; value gate closed (adopted). [Track](tracks/82-tokio-robustness/index.md).

---
- [x] **Track 83: Tonic interoperable RPC transport** — Done; conditional; value gate closed (adopted). [Track](tracks/83-tonic-robustness/index.md).

---
- [x] **Track 84: hecs ECS storage qualification** — Done; evaluation; value gate closed (rejected/retained native). [Track](tracks/84-hecs-robustness/index.md).

---
- [x] **Track 85: Clarabel convex solver qualification** — Done; conditional; value gate closed (adopted). [Track](tracks/85-clarabel-robustness/index.md).

---
- [x] **Track 86: rstar continuous spatial index qualification** — Done; evaluation accepted; verified with independent oracles. [Track](tracks/86-rstar-robustness/index.md).

---
- [x] **Track 87: geo geometry and route-position primitives** — Completed; adopted; verified with independent oracles. [Track](tracks/87-geo-robustness/index.md).

---
- [x] **Track 88: rsmpi native MPI qualification** — Done; conditional evaluation completed with REJECT (NO-GO) decision. [Track](tracks/88-mpi-robustness/index.md).

---
- [x] **Track 89: Tract inference qualification** — Done; conditional evaluation completed with REJECT (NO-GO) decision. [Track](tracks/89-tract-robustness/index.md).

---
- [x] **Track 90: Argmin calibration optimiser qualification** — Phase 0 closed, adoption deferred. [Decision](tracks/90-argmin-robustness/handoff.md#phase-0-closeout--25-november-2026).

---
- [x] **Track 91: rust-fmi adapter qualification** — Done; evaluation completed (rejected); value gate closed. [Track](tracks/91-fmi-robustness/index.md).

---
- [x] **Track 92: Sobol sequence qualification** — Evaluation closed with dependency adoption declined and the built-in versioned sequence qualified. [Evidence](tracks/92-sobol-burley-robustness/handoff.md#evaluation-closeout--23-november-2026).

---
- [x] **Track 93: sha2 robustness** — Completed (foundation); [plan](tracks/93-sha2-integrity/index.md).

---
- [x] **Track 94: tempfile robustness** — Completed (foundation); [plan](tracks/94-tempfile-publication/index.md).

---
- [x] **Track 95: thiserror robustness** — Completed (foundation); standard error derive consolidation; [plan](tracks/95-thiserror-contracts/index.md).

---
- [x] **Track 96: proptest robustness** — foundation; [plan](tracks/96-proptest-invariants/index.md).

---
- [x] **Track 97: tracing qualification** — Phase 0 closed, adoption deferred. [Decision](tracks/97-tracing-diagnostics/handoff.md#phase-0-closeout--25-november-2026).

---
- [x] **Track 98: loom qualification** — Phase 0 closed, adoption deferred. [Decision](tracks/98-loom-concurrency/handoff.md#phase-0-closeout--25-november-2026).

---
- [x] **Track 99: proptest-state-machine qualification** — evaluation; [plan](tracks/99-proptest-state-machine/index.md).

---
- [x] **Track 100: tracing-subscriber qualification** — Phase 0 closed, adoption deferred. [Decision](tracks/100-tracing-subscriber/handoff.md#phase-0-closeout--25-november-2026).

---
- [x] **Track 101: criterion existing-tooling** — [record](tracks/101-criterion-consolidation/index.md).

---
- [x] **Track 102: ode_solvers conditional** — Phase 0 closed, adoption deferred. [Decision](tracks/102-ode-solvers-qualification/handoff.md#phase-0-closeout--25-november-2026).

---
- [x] **Track 103: tungstenite conditional** — Phase 0 closed, adoption deferred. [Decision](tracks/103-tungstenite-transport/handoff.md#phase-0-closeout--25-november-2026).

---
- [x] **Track 104: tokio-tungstenite conditional** — Phase 0 closed, adoption deferred. [Decision](tracks/104-tokio-tungstenite-adapter/handoff.md#phase-0-closeout--25-november-2026).

## Inventory-first Polars sequencing — 23 October 2026

Polars inventory leads; sha2/tempfile/proptest are separate tracks with gates only on demonstrated dependent migration tasks. See [sequencing](dependency-sequencing.md). All implementation and acceptance statuses remain unchanged.

## Python runtime migration — 23 October 2026

- [~] **Track: Python 3.15 migration and qualification** — [Python 3.15 migration and qualification](tracks/105-python315-runtime-qualification/index.md); existing candidate evidence retained, main acceptance pending.

---

- [x] **Track 106: Scheduler Preview API Compatibility** — [archived record](archive/106-scheduler-preview-compatibility/index.md); additive preview API restored and reviewed, CareOps retained-pin acceptance passed, and parent pin left unchanged pending separate RNG migration.

- [x] **Track 107: CareOps staged allocation flow compatibility** — [accepted provider and bridge consumer](tracks/107-careops-staged-flow-compatibility/handoff.md#bounded-consumer-closeout--1-november-2026).

---
- [x] **Track 108: Scientific ecosystem alignment** — installed CareOps and Innovate checks passed against the selected provider candidate. [Evidence](tracks/108-scientific-ecosystem-alignment/handoff.md#installed-consumer-qualification--23-november-2026) · [Issue #336](https://github.com/edithatogo/kairos/issues/336).

---
- [ ] **Scientific ecosystem alignment (kairos)**
  [Historical proposal](tracks/108-scientific-ecosystem-alignment/historical-proposal/index.md) — linked delivery; native acceptance pending.
