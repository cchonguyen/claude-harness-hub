# Harness Specification (as built, Harness Lite)

**Snapshot:** 2026-12-14, engine `3.2.0` (`.harness-version`), plugin `0.5.2` (`plugins/harness/.claude-plugin/plugin.json`). Run the unit suite for the current test count.
**Rules agents follow:** `plugins/harness/contract.md`. This file describes the machinery behind them. Where the two disagree, the code wins; fix whichever document is wrong.
**History:** the 2026-11-06 as-built spec, with its LIVE/BUILT/INERT audit and drift register, is in `.spec/archive/HARNESS_SPEC_2026-11-06.md`. Why things changed is in `.spec/DECISIONS.md` and `.spec/plans/harness-lite.md`.

## 1. Delivery

```
Cloud environment setup script (copy: plugins/harness/setup-script.sh)
  └─ downloads hub main, installs plugins/harness → ~/.claude/skills/harness (keeps the old copy on failure)
Thread start
  └─ plugin "harness" loads
       ├─ contract.md  → added once per thread by hooks/standing-rules.mjs
       ├─ agents/      → harness:el-architect, harness:gf-coder, -verifier, -navigator, -clerk
       ├─ skills/      → grill-me
       └─ hooks/hooks.json → hooks/run.mjs <script>
run.mjs finds the repo's .harness/hooks/adapter.mjs (payload cwd, then CLAUDE_PROJECT_DIR, then cwd)
  and runs <script> through it. A repo without .harness/ is left alone.
adapter.mjs normalizes Claude Code and Antigravity payloads, runs .harness/hooks/<script>,
  logs a hook_error event when a script crashes, and exits 0 when the script no longer exists.
```

- Each repo runs the engine version it last synced, whatever plugin version is installed.
- Sessions start from a cached snapshot of the setup script (rebuilt when the script text or hosts change, or on expiry). At session start `standing-rules.mjs` runs `hooks/refresh.mjs` first: it copies a newer `plugins/harness` from the project folder or a repo folder under it, or in cloud sessions from hub `main`, so bump the plugin version with every plugin change. Hook scripts and the contract update in the same session; `hooks.json` and agent changes wait for the next snapshot.
- `.claude/settings.json` registers the same hooks for local Claude Code; `.agents/hooks.json` does it for Antigravity. Project threads ignore both.

## 2. Hooks

| Script | Event | Does |
|---|---|---|
| `standing-rules.mjs` (plugin) | SessionStart | Refreshes an older installed plugin (`refresh.mjs`), then adds the contract; falls back to the short standing rules when `contract.md` is missing |
| `session-start.mjs` | SessionStart | Vibe baseline snapshot, doctor probes, `harness-main-red` check, branch owner and "Where we left off" from the handoff, plugin-version banner, `heartbeat` event |
| `pre-tool-guard.mjs` | PreToolUse (Agent, Task, Edit, Write, NotebookEdit, Read, Grep, Glob) | Engine lock in spokes; plan, work and scope locks as warnings |
| `bash-guard.mjs` | PreToolUse (Bash) | Hard blocks (`lib/hard-blocks.mjs`), then advisory checks |
| `post-tool-scrub.mjs` | PostToolUse (Bash) | Trims passing test output, advances the Vibe green checkpoint, resets the strike counter, logs `verify_pass` |
| `post-tool-failure.mjs` | PostToolUseFailure (Bash) | Two-strike breaker: the same failure twice prints the stop-guessing notice. Environment errors (exit 127, missing module) do not count |
| `stop-guard.mjs` | Stop | Blocks a stop that leaves an `[IN_PROGRESS]` slice, an unwatched pull request, open checklist steps, a parked decision card, or an unverified merge with nothing to wake the thread. Blocks at most once per attempt |
| `el-exit-gate.mjs` | SubagentStop (el-architect) | The architect may exit only after leaving small slices with Target files and Verify commands |

## 3. Enforcement

**Hard blocks (exit 2, always):**
- `git push` with force flags or `+refspec`; `git branch -D`
- deploy commands (`npm run deploy`, `wrangler deploy|publish`, `firebase|netlify|fly|gcloud … deploy`, `vercel --prod`, `gh workflow run *deploy*`)
- `gh repo edit --visibility`
- in spokes: writes to `.harness/`, `.claude/` (except `project-rules.md` and `settings.spoke.json`), `.harness-version`, `.spec/harness.json`, `.spec/EXTERNAL_AGENT_RULES.md`, and the harness block in `AGENTS.md` (engine lock)

**Warnings (allow, append an event):** an edit with no slice (`plan_lock_warn`), a second `[IN_PROGRESS]` slice (`work_lock_warn`), an edit outside the slice's Target files (`scope_lock_warn`).

**Pull request checks:** spokes call the hub's reusable `Harness gate` workflow and run `harness-pr-check.yml`. `pr-check` fails only on tests, typecheck, lint or build. Scope and risk lines are notes, except `Needs owner` (production migration, schema, auth or secrets), which asks for Charlie's yes before merge. The gate opens a slice issue from the PR and adds `Closes #N` when the PR has none. The hub runs only `Harness PR check` on its own PRs.

## 4. Slices

- One line in `.spec/PROGRESS.md`; the contract gives the format. `start-slice.mjs` anchors a planned slice or opens an on-the-fly one (`--adhoc`). Only owner tripwires refuse an on-the-fly slice.
- `finish-slice.mjs` marks the line `[x]` and commits only the slice's files plus `.spec/PROGRESS.md` and `.spec/SESSION_HANDOFF.md`. It adds `Scope-Widened:` and `Spec-Bypass:` trailers when they apply; CI is the verifier. Referee and telemetry trailers are retired (slice 21.259).
- `navigator.mjs --archive` moves finished slices to `.spec/archive/HISTORY.md`; `navigator.mjs --check` (`npm run lint`) checks Atlas links and line budgets.

## 5. State

| Path | Written by | Read by | In git |
|---|---|---|---|
| `.spec/PROGRESS.md`, `SESSION_HANDOFF.md`, `DECISIONS.md`, `plans/` | threads, slice scripts | guards, CI, status page | yes |
| `.spec/.events/<session>.jsonl` | every hook through `lib/event-log.mjs` | `triage-events.mjs` | no |
| `.spec/.strike-counter.json` | `post-tool-failure.mjs`, `post-tool-scrub.mjs` | the breaker | no |
| `.spec/.vibe-checkpoint.json`, `refs/harness/*` | `lib/vibe.mjs` | `pre-tool-guard.mjs --restore` | no |
| `/tmp/harness-session-state.json` | `session-start.mjs`, `doctor.mjs` | guards | no |

## 6. Telemetry

- **Event log** (`lib/event-log.mjs`): one JSON line per event, `{v, ts, session, kind, source, slice, detail}`, under 4 KB, append-only, never throws. Kinds include `heartbeat`, `hook_error`, `plugin_version_mismatch`, `plan_lock_warn`, `work_lock_warn`, `scope_lock_warn`, `spec_bypass`, plus the `status-batch.mjs` events (`verify_pass`, `slice_start`, `slice_finish`, `baton_pass`).
- **Reading it:** `node .harness/scripts/triage-events.mjs [--session id] [--json]` groups failures per session and lists sessions with no heartbeat. Nothing runs it automatically, and the log lives only as long as the container.
- **Retired:** commit receipts and the telemetry workflow (slice 21.263, stub deleted in 21.266), and the per-call session log `.spec/.session-telemetry.json` with its PostToolUse hook (slice 21.267). Nothing read them after the Referee trailers went.
- **Doctor** (`doctor.mjs`, run at session start): `gf-coder-registered`, `handoff-fresh`, `spec-writable`, `spoke-engine-hash` (not implemented) and `plugin-current`.

## 7. Agents

Five definitions, one source: `plugins/harness/agents/`. `node .harness/scripts/hub-sync.mjs sync-agents` copies them to `.claude/agents/`, `.harness/agents/` and `.agents/`, and compiles `.harness/agents/runtime-payloads.json` for Antigravity; a test fails on drift. `el-architect` runs on Opus, the `gf-*` agents on Haiku. Subagents are optional; the thread's own model is whatever the project picked.

## 8. Hub and spokes

- `node .harness/scripts/hub-sync.mjs pull` (from a spoke) or `/sync-harness` copies `.claude/`, `.harness/` and the workflow templates. A manifest in the spoke records synced files, so files the hub drops are removed on the next sync. `plugins/` never syncs.
- The first sync on a spoke has no manifest, so it cannot remove files dropped earlier; delete those by hand in a separate PR.
- Spokes: Concert-Tracker, Job-Application-Tracker-2.0, music-visualizer, media-recommendation, charliechonguyen.com, chobeatz.com.
