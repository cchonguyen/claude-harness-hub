# Context Atlas

The single entry point and registry for harness-hub specification artifacts. Definition and rules: [docs/CONTEXT_ATLAS.md](../docs/CONTEXT_ATLAS.md).

## Sector 000 Card Catalog
- `000` [CLAUDE.md](../CLAUDE.md) — Rules that load into every Claude Code thread
- `010` [AGENTS.md](../AGENTS.md) — Universal agent catalog & role definitions
- `020` [docs/CONTEXT_ATLAS.md](../docs/CONTEXT_ATLAS.md) — Atlas definition & rules

## Sector 100 Work Dispatch
- `110` [.spec/PROGRESS.md](PROGRESS.md) — Active slice queue & lock
- `120` [.spec/archive/HISTORY.md](archive/HISTORY.md) — Completed slice archive
- `130` `.spec/BLACK_BOX.md` — Sector 130 flight-recorder dump on 2-strike failure
- `140` [.spec/SESSION_HANDOFF.md](SESSION_HANDOFF.md) — Session handoff state

## Sector 200 Boundaries
- `210` [.spec/boundaries/locks.md](boundaries/locks.md) — File lock invariants & spoke boundaries
- `220` [.spec/boundaries/do-not-build.md](boundaries/do-not-build.md) — Strictly out-of-scope list
- `230` [.spec/EXTERNAL_AGENT_RULES.md](EXTERNAL_AGENT_RULES.md) — Rules for external agents

## Sector 300 Contracts
- `305` [.harness/config/thresholds.json](../.harness/config/thresholds.json) — System thresholds & line budgets
- `310` [.spec/contracts/referee.md](contracts/referee.md) — Referee script: baton trust check and lull detection (trailers retired)
- `320` [.spec/contracts/circuit-breaker.md](contracts/circuit-breaker.md) — Circuit breakers & freeze protocol
- `330` [.spec/contracts/baton-pass.md](contracts/baton-pass.md) — Dual platform handoff contract
- `340` [.spec/contracts/review-relay.md](contracts/review-relay.md) — Structured review registry & PR scope gate

## Sector 400 System Spec
- `400` [.spec/SYSTEM_SPEC.md](SYSTEM_SPEC.md) — System specification & contracts (design intent)
- `401` [.spec/HARNESS_SPEC.md](HARNESS_SPEC.md) — As-built harness specification (what runs today)
- `402` [.spec/archive/HARNESS_SPEC_2026-11-06.md](archive/HARNESS_SPEC_2026-11-06.md) — 2026-11-06 as-built spec with its audit and drift register (history)
- `410` [.spec/DECISIONS.md](DECISIONS.md) — Architecture Decision Records (ADRs)
- `420` [.spec/OVERVIEW.md](OVERVIEW.md) — Project overview & test status
- `430` [.spec/AI_STUDIO_RULES.md](AI_STUDIO_RULES.md) — AI Studio rules template
- `440` [.spec/plans/README.md](plans/README.md) — Plan-merge approval format
- `441` [.spec/plans/harness-doctor-phase1.md](plans/harness-doctor-phase1.md) — Phase 1 doctor and telemetry plan (slices 10.1, 10.2)
- `442` [.spec/post-mortems/dispatch-telemetry-2026-11-06.md](post-mortems/dispatch-telemetry-2026-11-06.md) — Dispatch telemetry post-mortem and gate-off record (slice 10.8)
- `443` [.spec/post-mortems/harness-council-review-2026-11-06.md](post-mortems/harness-council-review-2026-11-06.md) — Post-mortem and questions for external council review
- `444` [.spec/SCOUT.md](SCOUT.md) — Latest /triage scout metrics (files touched, contract change, cross-module)
- `445` [.spec/plans/on-the-fly-slices.md](plans/on-the-fly-slices.md) — On-the-fly slices plan (slices 18.1 to 18.3)
- `446` [.spec/plans/harness-consistency.md](plans/harness-consistency.md) — One consistent harness for all repos (slices 19.1 to 19.3)
- `447` [.spec/plans/harness-lean.md](plans/harness-lean.md) — Lean harness plan (slices 20.1 to 20.10)
- `448` [.spec/plans/harness-lean-followups.md](plans/harness-lean-followups.md) — Settled audit decisions (slices 20.241, 20.242)
- `449` [.spec/plans/harness-lite.md](plans/harness-lite.md) — Harness Lite plan from the 2026-12-14 audit (slices 21.257 to 21.264)
