# Python runtime inventory

## Active entry points — 27 November 2026

The [path and evidence record](active-entrypoints-20261127.json) classifies all
129 tracked Python files at `d11cc3bb` plus the reviewed changes,
including tests and retained reference programs. It records 38 Actions jobs
that select checkout-local CPython 3.15.2 and one isolated scanner job. The
binding status aggregator consumes job results without running Python.

| Surface | Interpreter and qualification |
| --- | --- |
| Development and bootstrap | `.python-version`, mise, Devbox, the Dev Container feature and shell/PowerShell bootstrap select final 3.15.2. `just dev-validate` selects this checkout's executable directly. The Python step passed with a failing ambient executable first on PATH. The existing Devbox fresh/repeat-startup run covers unchanged inputs. |
| CI and automation | Jobs use the setup action followed by `scripts/python_runtime.py --github` and the verified PATH. Archive dispatch selection also has an isolated pre-check. FAIR metadata CI now installs its existing pinned `howfairis` in the selected environment. The actual assessment ran on 3.15.2 and returned its advisory result. The Track 36–40 validator verifies the checkout interpreter for its Gym, offline cloud and Kubernetes probes and checks the operator's exact terminal diagnostic. |
| Privacy scanner | The pinned shared action uses its own hash-locked environment. Its exact passing run selected CPython 3.12.16. Presidio 2.2.366 declares `>=3.11,<3.15`. [Hosted run](https://github.com/edithatogo/kairos/actions/runs/45840031241) · [Package metadata](https://pypi.org/pypi/presidio-analyzer/2.2.366/json) |
| Packages and bindings | The three `pyproject.toml` files select `>=3.15.2,<3.16`. The bootstrap, archive, package, Gym and Syft locks retain their scopes. Fresh bootstrap and archive lock installs passed. Current-main bindings and the unchanged installed extras and release dry-run receipts cover the package consumers. |
| Container helpers | The pinned Alpine image executed 3.15.2 in `/work/.venv` on Apple Container Linux ARM64 and byte-verified a fictional telemetry copy. The Kubernetes renderer passed its offline tests and precise invalid-parallelism control. |
| Notebooks | The two local tutorials have selected-kernel receipts. The model zoo tour has no code cells. The three Colab notebooks require provider kernel, dependency and device evidence. The notebook validator checked the five executable notebooks. |
| Retained and held work | Dated reference programs, version-negative fixtures and release provenance retain their original identities. HPC controllers and the live cloud or distributed operations they describe remain on hold. |

The local checks qualify the Python routes exercised by the record. The
normal hosted checks for this source packet, managed dependency edges and
accelerator qualification remain open. The native Dev Container host and the
full Windows Track 36–40 run have their own runtime checks.

## Historical inventory — 23 October 2026

[Hashed inventory](inventory.json) covers 90 tracked Python source/test files and 38 workflows. Actual local execution reports 3.15.1 with this checkout's `.venv` prefix. Historical evidence is retained with its original dates/versions; it is not an active runner.

| Surface | Implemented route | Acceptance still required |
|---|---|---|
| Development/bootstrap/IDE | Exact 3.15.1 local environment and version/prefix guard; devbox activation and devcontainer interpreter selection; no replacement of existing environments | Terminal retained-main environment handover; native devcontainer execution |
| CI helpers and language jobs | Setup-selected 3.15.1 bootstraps verified local `.venv` after checkout; later commands/subprocesses inherit verified PATH; archive preflight verifies local interpreter before pins/API use | Final-head required checks, real Windows/Linux/macOS prefix logs and main readback |
| Python/Gym bindings | >=3.15.1,<3.16; exact current dependency locks and fresh local wheel install; previous 21 binding/6 Gym tests and package build/twine evidence retained | Hosted final-head binding/package proof; unsupported private prototypes retain their owners |
| Containers | Exact digest-pinned Python 3.15.1 image; `/work/.venv` selected for runtime telemetry; static guard rejects old image/missing environment/wrong PATH | Existing hosted Docker build plus actual runtime prefix probe; local daemon remains unavailable |
| Templates/current instructions | 3.15.1 metadata/ABI target/website/release checklist; removed unused pre-tomllib fallback; actual 27 Cargo manifests parse | Final rendered/docs/package checks |
| Dependency/security tools | Current 3.15-compatible exact roots and universal locks; native macOS Syft and verified Linux wheels retained; strict hashes/identity checks | Hosted Linux native Syft and final security checks |
| External/older consumers | Runtime/Polars/FMI/GPU/MPI source and CareOps runtime pin preserved; stable history stays recoverable | Paired repo accepts its own migration and pin/reconciliation gates separately |

Track 105 remains In Progress. Full native qualification from the preserved candidate is reused only for unchanged source/locks. The earlier broad Python run retains its unrelated expired security-fixture and missing website-helper failures, and full Conductor still has the recorded pre-existing ledger/Track52 status defects. Those failures are not waived or reclassified as passes. No current-main, release, native platform or operational handover acceptance follows from this inventory.

Focused selectors, per-worktree caches and zero retries are documented. pytest-difftest 0.3.0 remains blocked by its reported PyO3 Python support ceiling, without another failed build or bypass. Required full milestone/security/coverage/clean-package gates remain.
