# Track 20 Plan: OpenSSF, Supply Chain Trust & Institutional Readiness

## Phase 0 - Scope lock

### Task 0.1 - Read the release contracts
- Review core, FFI, Arrow, conformance, versioning, and release contracts.
- Record which release claims this track can approve and which it can only escalate.
- Open an ADR if the track needs to change a published compatibility or trust promise.

### Task 0.2 - Lock the owned surface
- Keep the work to `conductor/tracks/20-openssf-supply-chain-institutional-trust/`.
- Update only `conductor/delivery-readiness-checklist.md` and `conductor/quality-gates.md` outside the track folder.
- Capture any overlap with CI, release, or docs as a handoff note rather than a code change.

## Phase 1 - Build the release-evidence pack

### Task 1.1 - Define the trust checklist
- Name the minimum evidence for alpha, beta, RC, and 1.0.
- Include `SECURITY.md`, `CODEOWNERS`, `.github/workflows/scorecard.yml`, `.github/workflows/dependency-review.yml`, `.github/workflows/sbom-attestations.yml`, `.github/workflows/release-attestations.yml`, SBOM, provenance, and release note requirements.
- Mark unsupported tooling as allowed-failure only while the toolchain is unavailable.

### Task 1.2 - Define exception handling
- Document how an exception is recorded, who can approve it, and what stage it blocks.
- Distinguish temporary operational exceptions from permanent policy waivers.

## Phase 2 - Wire the gates

### Task 2.1 - Update global readiness docs
- Add the concrete OpenSSF and supply-chain checks to `conductor/delivery-readiness-checklist.md`.
- Add the corresponding commands or gates to `conductor/quality-gates.md`.

### Task 2.2 - Make the checks machine-readable where possible
- Prefer file-existence, workflow-presence, and artifact-generation checks for the exact workflow files above.
- Keep human review only for policy exceptions, release waivers, and any allowed-failure toolchain gap.

## Phase 3 - Handoff and release planning

### Task 3.1 - Prepare release-manager notes
- State exactly which missing items block alpha, beta, RC, or 1.0.
- List the artifact names and workflow files that a release manager should inspect.

### Task 3.2 - Cross-track communication
- Provide a short handoff for CI, release, and red-team subagents.
- Do not ask other workers to author the policy text that this track owns.

## Phase 4 - Closeout

### Task 4.1 - Run the docs gates
- Check markdown links.
- Validate Mermaid diagrams.
- Confirm the readiness checklist references this track's gates.

### Task 4.2 - Update the risk register
- Mark resolved risks as mitigated.
- Escalate unresolved supply-chain risks to release blockers.

## Current implementation notes

- Task 1.1 evidence is implemented in `supply-chain-plan.md` as a staged release trust checklist with machine-checkable references.
- Task 1.2 exception handling is implemented in `supply-chain-plan.md` with temporary operational exceptions, release-stage exceptions, and permanent policy waivers.
- Task 2.1 readiness wiring is implemented in `conductor/delivery-readiness-checklist.md`.
- Task 2.2 machine-readable gate references are implemented in `conductor/quality-gates.md` and mirrored in `test-matrix.md`.
- Task 3.1/3.2 handoff evidence is updated in `handoff.md`, with residual risks recorded in `risk-register.md`.
## Phase closeout gate

Before any task or phase in this track is marked complete, and before the next phase begins:

1. Run `$conductor-review` against this track and the current diff.
2. Auto-apply accepted review fixes inside this track's owned paths.
3. Record rejected, cross-track, or blocked-path fixes in `handoff.md`.
4. Update the track registry/status surfaces: `conductor/tracks.yaml` (authoritative machine-readable registry), `conductor/tracks.md` (human index), `conductor/phase-closeout.yaml` (review ledger), `conductor/status.md` (narrative status), and `conductor/implementation-readiness.md` or `conductor/track-map.md` when readiness, ownership, dependency, gate, or wave data changes.
5. Run `pwsh -NoProfile -File scripts/validate_conductor_phase_gates.ps1` plus the gates listed in `test-matrix.md`.
6. Commit and push the cleaned slice, then record the commit SHA or blocker in `handoff.md`.
7. Run `pwsh -NoProfile -File scripts/validate_conductor_git_closeout.ps1 -RequireCleanWorkingTree` to verify recorded commits, pushed refs, and cleanup state.
8. Advance the next phase only after there is no in-scope unstaged or untracked work except documented draft satellites.

## Maintenance follow-through: repository-standards #57 (18 December 2026)

The [canonical remediation issue](https://github.com/edithatogo/repository-standards/issues/57)
owns current receiving status. This bounded Track 13/20 handoff repairs Scorecard
publication and the receiving Vite template test contract; it does not reopen the
completed release-trust phases or waive their gates.

- Keep the publishing job within the pinned upstream action allowlist.
- Retain emitted JSON and SARIF, verify the public API against the emitted scan
  identity, and keep the shared alert gate bound to the uploaded SARIF commit.
- Test publication failure, stale and superseded results, malformed records and
  bounded read-only polling through the required code-health job.
- Keep the Vite template oracle at its reviewed 8.3.7 pin and run docs validation
  whenever any consumed lock or template input changes.
- Receive the candidate through ordinary required checks, then append an actual
  default-branch publication observation to #57 before claiming completion.

The [single measurement and decision receipt](scorecard-20261218.json) preserves
the before/after reports and exact retry rejection. Remaining native and tooling
updates stay with existing PRs #526, #492 and #493 and the Renovate dashboard #136.
