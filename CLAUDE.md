# Harness Hub

@.claude/harness-rules.md

This repo is the source of the harness. The shared rules every thread follows are in `plugins/harness/contract.md`; the plugin adds them once per thread at session start. This file holds only what is specific to working in the hub.

## What lives here
- `plugins/harness/`: the plugin threads load (contract, hooks, subagents). The cloud setup script `plugins/harness/setup-script.sh` installs it from `main`.
- `.harness/`: hooks, scripts, design system and templates that spokes receive by sync (`node .harness/scripts/hub-sync.mjs`). `plugins/` is never synced.
- `.claude/`: slash commands and `harness-rules.md`, also synced to spokes.
- `.spec/`: the hub's own queue, history, decisions and plans.
- Engine files change here only. A spoke edit to `.claude/`, `.harness/` or `.harness-version` is refused.

## Verification
Run both once after the final edit, before every commit, and put the real results in the pull request:
1. `node --test plugins/harness/test/run.test.mjs .harness/hooks/lib/*.test.mjs .harness/scripts/*.test.mjs .harness/scripts/lib/*.test.mjs`
2. `npm run typecheck --silent && npm run lint --silent`

The lint step includes the navigator check: every new file under `.spec/` needs a coordinate in `.spec/ATLAS.md`.

## Hub pull requests
- `pr-check` is the hub's one CI check. The hub hosts the spoke slice gate and does not run it on its own pull requests.
- Label a slice that changes a check or gate `gate-change`.
- A change to the contract changes every thread's behaviour. Keep it under 9,000 characters (a test enforces this) and say in the pull request which rule changed.
