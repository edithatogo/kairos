# Native-core-v1 beta migration

The local candidate is `0.4.0-beta.1` and the Python distribution version is
`0.4.0b1`. The release label identifies the SDK and C archives. Rust crate
versions and dependency resolution inside the SDK stay as recorded in its
`Cargo.lock`. The wheel needs CPython 3.15.2 and the matching ABI v1 library
selected by absolute path. [Native core scope](../../release/beta-scope.md).

## Install and verify

Start from the reviewed source commit with Rust 1.99.1 and a verified repo-local
CPython 3.15.2. Install the packaging tools from
`scripts/package-python-tools.lock` with hash checking. Build into a new
directory on the target architecture and retain the installation receipt.

```sh
.venv/bin/python packaging/scripts/qualify_native_beta.py \
  --release-version 0.4.0-beta.1 --output "$candidate_build"
```

Check the release inventory and `SHA256SUMS` in the received `artifacts`
directory before unpacking. Use the SDK from its extracted directory with
the locked crate dependencies. Build C consumers against its matching
`include/kairo_ecs.h` and shared library. Create a dedicated Python
environment and install the wheel from the verified directory.

```sh
uv venv --python 3.15.2 "$candidate_env"
"$candidate_env/bin/python" -Ic \
  'from pathlib import Path; import sys; assert sys.version_info[:3] == (3, 15, 2); assert Path(sys.prefix).resolve() == Path(sys.argv[1]).resolve()' "$candidate_env"
uv pip install --python "$candidate_env/bin/python" --no-index --no-deps \
  "$candidate_bundle/kairo_ecs-0.4.0b1-py3-none-any.whl"
KAIRO_ECS_FFI_LIBRARY="$candidate_library" "$candidate_env/bin/python" -Ic \
  'from kairo_ecs import NativeEngine; e = NativeEngine(); e.schedule_at(7); assert e.step() and e.current_time_ticks == 7; e.close()'
```

Keep the prior wheel and native library together. Use a separate directory
for the candidate, verify its digests, install and run the smoke test before
switching the launcher. Complete active runs and close their handles before
switching. Restore the previous launcher selection as a pair if the new
installation fails, then start a fresh process and rerun the smoke test.

The [upgrade probe](../../../packaging/scripts/verify_native_beta_upgrade.py)
checks the retained Phase 0 pair, rejects a truncated incoming ABI archive
while the baseline remains usable, activates the candidate, then restores
the original package and native-library digests with the original trace.

```sh
.venv/bin/python packaging/scripts/verify_native_beta_upgrade.py \
  --baseline "$phase0_bundle" --candidate "$candidate_bundle" --output "$recovery_run"
```

## Replay and compatibility

For exact `v0.4.0-alpha.1` replay, retain the released source archive, lock,
model input and seed. The alpha Rust stream uses SplitMix64. The new Rust
stream uses ChaCha8. With seed 7 and entity 42 generation 0, the first draw
changes from `58032735` to `4087599687`. The alpha source still returns
its original four draws after switching back. Record source, generator and
seed with new results and rebaseline stochastic workloads.

For Rust RNG checkpoints, save and restore within the supported ChaCha8
checkpoint version. The installed SDK restored mid-buffer samples and
rejected a mismatched generator or version. ABI v1 engine handles are
process-local. Restart C and Python runs from known inputs after a package
switch. Persisted whole-engine checkpoint compatibility belongs to its
own capability track. [Replay scope](../../release/beta-scope.md#alpha-replay-compatibility).

Use Rust APIs for operations beyond the C and Python ABI contract. The
separate TypeScript/Wasm and .NET profiles have their own artifact selection
and evidence. [Adapter qualification](../109-rust-only-runtime/handoff.md#adapter-profile-qualification--27-november-2026).

Registry uploads, release tags and public package distribution require a
separate maintainer decision and evidence tied to the bytes selected for
publication. [Release gates](../../release-gates.md).
