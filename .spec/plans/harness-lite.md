# Plan: harness-lite
- slice: 21.257
- slice: 21.258
- slice: 21.259
- slice: 21.260
- slice: 21.261
- slice: 21.262
- slice: 21.263
- slice: 21.264

Source: the 2026-12-14 audit [Harness simplification review](https://claude.ai/artifact/Kntd6LU5JBJ3RibiHzaJtA). Charlie chose D1 to D5, option A each, on 2026-12-14 ("D1: A, D2: A, D3: A, D4: A, D5: A"). D6 (rollout): Charlie chose "All repos at once" on 2026-12-14. After the hub slices merge, every spoke (Concert-Tracker, music-visualizer, media-recommendation, Job Tracker, charliechonguyen.com, chobeatz.com) gets the sync in one pass, with spoke slice-gate, Referee-watch and telemetry workflows retired in the same sync PR.

Rule for what may block (D2): a check blocks only when the action is irreversible or touches production data or secrets, and the check has stopped something real at least once. Everything else is a visible note in the PR.

- **21.257 (D1):** one shared contract (about 120 lines) in the plugin, added once per thread by `standing-rules.mjs`. Hub `CLAUDE.md` and `.claude/harness-rules.md` shrink to a pointer and project facts. GitHub work uses `gh api`. Fixed report: Outcome, What changed, Checks, Live?, Needs you.
- **21.258 (D2):** `pr-scope-check` turns scope, line budgets, the AGENTS.md, file-deleted and lockfile tripwires, and the test-file rule into notes. Engine lock still fails. Migration, schema, auth and env changes print a Needs-owner note, and auto-merge waits for Charlie on those only.
- **21.259 (D2):** `finish-slice` marks a slice done and moves it to history, with no Referee trailers. The slice-gate and Referee-watch templates stop checking trailers. Retires the standing rules "music-visualizer: every change goes through the slice gate" and "never hand-stamp trailers" (Charlie, D2).
- **21.260 (D2):** in-thread guards: the fast-path budget goes, the doctor gate becomes a banner report, the one-active-slice lock becomes a warning. Hard blocks and the engine lock stay.
- **21.261:** completion loop: the Stop hook sees PRs opened with `gh api` and blocks a stop after a merge unless a check-in is scheduled or the deploy was verified.
- **21.262 (D4):** a grill-me skill in the plugin (decision brief, one question at a time, playback, one approval) and `/spec` rewritten to run it in the main thread.
- **21.263 (D5):** retire PR-body receipts and the telemetry workflow.
- **21.264 (D3):** a workflow opens or links the slice issue when a slice PR opens.

Not in this plan: the design-system rewrite to principles first (waits on whether the Gemini design handoff continues), which follows separately.
