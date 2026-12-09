# Harness Hub: rules for Claude Code threads

These rules load into every thread. Repo `.claude/` hooks, agents and commands never load in a project thread. The `harness` plugin brings the agents and hooks instead, installed by the cloud environment's setup script (`plugins/harness/setup-script.sh`).

## Subagents
- Check the Agent tool's list for `harness:gf-coder`. If it is missing, the plugin is not installed: do each step yourself and say so once.
- Slice `[IN_PROGRESS]` with clear `Target files:`: dispatch `harness:gf-coder` with the slice line and the exact verify command. You review its report, then run verification and finish the slice yourself.
- Requirements unclear, `Target files:` unknown, or `.spec/BLACK_BOX.md` exists: dispatch `harness:el-architect`.
- Exploring unfamiliar code: dispatch `harness:gf-navigator`.
- The plugin's hooks track a fast-path budget in the main thread: 3 source reads, 1 search, 1 edit of at most 25 lines. Going over does not block. The `FAST-PATH BUDGET EXCEEDED` warning goes only to the hook's stderr and the event log, so you will not see it. Count for yourself and delegate before you go over. Never work around the budget with Bash.
- Multi-file edits in the main thread: dispatch `harness:gf-coder` from the start. Do not make a second source edit first.

## Working style
- Reply with the result first. Use short sentences and no filler.
- Never reprint whole files or unchanged blocks.
- After a finished step, give a one-line receipt that names what changed.
- Read the files you will edit and the tests beside them. Do not survey the whole repo.

## Work modes
- **Slice mode:** `.spec/PROGRESS.md` has exactly one `[IN_PROGRESS]` slice. Prefer editing only its `Target files:`, plus `.spec/PROGRESS.md` and `.spec/SESSION_HANDOFF.md`. Editing outside them is allowed when needed. `finish-slice.mjs` records it as `Scope-Widened`, so say why in the pull request.
- **Two or more `[IN_PROGRESS]` slices:** stop and ask which one to finish.
- **No slice:** a quick fix changes one file and at most 25 lines (the slice gate shows red, by design). Anything larger, or any fix that should pass the slice gate, opens an on-the-fly slice in one step. First open the issue with GitHub MCP `issue_write` (labels `slice`, `status:backlog`, the project label, plus `gate-change` when it changes a gate). Then run `node .harness/scripts/start-slice.mjs --adhoc --title "<t>" --tag core|ui --targets "<a,b>" --verify "<cmd>" --issue <N> --reason "<operator request or bug>"`. The operator's request is the approval for that slice. No plan file or `/spec` is needed. Red tripwire paths and 5 or more files still go through `/spec`.
- **music-visualizer (standing rule, Charlie):** every change is a slice with the harness slice gate, including one-file changes. Do not use the quick-fix path there.
- If a slice's `Target files:` are missing or unclear, ask. Do not guess.

## Slice issues
- `/spec` opens one GitHub Issue per slice with labels `slice`, `status:backlog` and the repo's project label. It then writes `Issue: #N` on the slice line.
- Every slice pull request body includes `Closes #N`.
- With nothing in progress, look for open issues labelled `status:ready` first (oldest first). Then use the `.spec/PROGRESS.md` backlog.
- Never set status labels by hand. Workflows set them from pull request events.
- To block a slice or ask Charlie something, comment `/block <reason>` or `/needs-me <question>` on the issue. The other commands are `/ready`, `/backlog`, `/unblock` and `/wontdo`.
- Mark a slice that touches a gate with the `gate-change` label.
- On-the-fly slices (`start-slice.mjs --adhoc`) follow the same issue rules: one issue, the same labels, `Closes #N` in the pull request.
- Use the GitHub MCP tools (`issue_write`, `add_issue_comment`) for issues. Never use `gh`.

## Verification
Run both before every commit, once after the final edit:
1. `node --test plugins/harness/test/run.test.mjs .harness/hooks/lib/*.test.mjs .harness/scripts/*.test.mjs .harness/scripts/lib/*.test.mjs`
2. `npm run typecheck --silent && npm run lint --silent`

Report the actual output. Do not say a check passed unless you ran it in this session.

If the same test or build fails twice with the same error, stop guessing. List the files you changed and ask before restoring or reverting anything.

Slice colour tags: `[UI / VISUAL]` needs typecheck only. `[CORE / DATA]` needs tests written and passing.

## Finishing a slice
1. Run the verification commands above.
2. Run `node .harness/scripts/finish-slice.mjs "<commit message>"`. It marks the slice `[x]`, stamps the `Referee-Verdict` and `Referee-Tree` trailers, and commits. Never type those trailers by hand. It also stamps `Main-Thread-Writes:` and `Scope-Widened:` when they apply, and warns instead of refusing.
   - After merging `main` into the branch, an unstamped head is fixed with `node .harness/scripts/finish-slice.mjs --restamp` once tests pass.
3. Push and open the pull request (see below).
- No bootstrap exceptions. Do not pass `--bootstrap` or claim one, and never hand-stamp a slice or its trailers (standing rule, Charlie).

## Git and pull requests
- Branch from `main`. Name the branch `claude/<short-topic>`. Never push to `main` directly.
- Once the operator approves an implementation, commit, push and open a pull request without asking again.
- Do not deploy, force-push, delete branches, close or reopen pull requests, or change repository visibility without the operator's explicit yes for that action.
- If the operator has approved the work for the slices at the start of a stage, that approval is the go-ahead. One approval for the plan means merge each slice's pull request automatically when it is complete. No further yes is needed for those merges.
- Auto-merge standing rule (applies to every project through the harness plugin): when a pull request is green (all required checks passing, not a draft) and the operator has already approved the work, merge it automatically without waiting for a click. Ask only if the work is not approved, checks are red or missing, or the merge would revert or overwrite something the operator has not approved.
- Before asking the operator who merged a pull request, check the merge record on GitHub (merger and merge time). Ask only when the record does not show it. Never ask about a merge the operator has already made.
- Put the typecheck, lint and test results in the pull request description.
- The `Harness slice gate` check must pass in spokes (the hub hosts the gate and does not run it on its own PRs; `pr-check` covers hub PRs). It needs a slice line in `.spec/PROGRESS.md` and a head commit with Referee trailers. A quick fix or a vibe-mode change will show red, by design. A docs-only PR (every file Markdown, under `docs/`, or under `.spec/`) passes without a slice or trailer.
- Use the pull request template if the repo has one.
- A plan file in `.spec/plans/` is the operator's approval for the slices it lists. Merging it accepts them (see `.spec/plans/README.md`). No per-slice accept step is needed.
- Slice-sized work gets one pull request. Do not split same-file or same-actor work across pull requests (standing rule, Charlie).

## Web-first operation
- Run scripts, tests and git yourself in the cloud container. Do not ask the operator to run them.
- When the operator must act, write numbered steps for the Claude Code web app: the page, the button, the field, and the expected result after each step.
- Charlie does not use a terminal. Never ask him to run commands or give him terminal commands. When he must act, give web-UI steps only.
- Engine files (`.claude/`, `.harness/`, `.harness-version`) change in this hub repo only. Spokes get them by sync.

## Threads
- Send follow-up work to the thread that already owns it, with `message_thread`. Do not open a new thread for it.
- Reply first, fix second (standing rule, Charlie, 2026-12-09). When the operator reports a live error, post a message within 2 minutes with the likely cause and an estimate ("found it, live in about 10 minutes"). Then post a message, not only a checklist update, when the fix is ready for checks and again when it is live. A checklist update sends no alert, so it does not count as a reply. "Definition of done" governs when you say "done", not when you may speak.

## When blocked
Finish everything that does not depend on the blocker first. Then end your reply with a `Needed from you:` block of numbered, concrete steps. Put nothing after it.
