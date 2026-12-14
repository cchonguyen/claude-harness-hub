# Contract: Referee script (Atlas Sector 310)

`referee.mjs` is a zero-dependency script that reads repository state and never edits source code.

## Status (Harness Lite, 2026-12-14)
- `finish-slice.mjs` no longer stamps `Referee-Verdict`, `Referee-Tree`, `Referee-Engine` or `Telemetry-*` trailers (slice 21.259). CI (`pr-check`) is the verifier.
- `finish-slice.mjs` still adds `Scope-Widened: <files>` when files outside `Target files:` changed, and `Spec-Bypass:` trailers copied from an on-the-fly anchor. Both are information, not gates.

## What the script still does
- **`verifyHeadTrust`** (used by `baton-pickup.mjs`): trusts `HEAD` only when it carries `Referee-Verdict: VERIFIED`, the tree matches `Referee-Tree`, the working tree is clean and the engine hash matches. New commits carry no trailer, so `/pickup` re-runs the quick checks.
- **`checkScopeFromHead`**: compares a branch diff with the target files read from `HEAD:.spec/PROGRESS.md`, so the working copy cannot widen scope after the fact.
- **`detectNaturalLull`**: flags a stopping point after a 2-strike restore, before a `[RED]` slice or a risk or domain shift, or when every slice in `PROGRESS.md` is done. The session tool-call counters it once read were retired in slice 21.267.

The trailer threat model that used to live here is in git history and in `.spec/archive/HARNESS_SPEC_2026-11-06.md`.
