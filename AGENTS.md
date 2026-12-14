# AGENTS.md

## Harness (shared rules for any agent)

This repo follows the claude-harness-hub harness. In this hub the full rules are in `plugins/harness/contract.md` and `CLAUDE.md`; this file keeps only what an agent that reads nothing else needs. Spokes carry the same text as a managed block in their own `AGENTS.md`.

### Slices and checks
- Work is tracked as slices in `.spec/PROGRESS.md`. Start one with `node .harness/scripts/start-slice.mjs <id>`, or `--adhoc` for a bug fix or small request, and close it with `node .harness/scripts/finish-slice.mjs "<msg>"`.
- Run the project's typecheck, lint and test commands (see `CLAUDE.md`) once after the final edit, and put the results in the pull request.
- Subagents are optional. Antigravity payloads for `define_subagent` are in `.harness/agents/runtime-payloads.json`.

### Deploys and merges
- Never deploy from an agent session. Production deploys run from GitHub Actions when a PR merges into `main`, unless this repo's `CLAUDE.md` says otherwise.
- If the branch is behind `main`, merge `origin/main` into it (never rebase or force-push a shared branch), then re-run the checks.
- Done means merged and verified live. Keep harness syncs separate from feature PRs.
