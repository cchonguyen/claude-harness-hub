# Harness contract (Harness Lite)

The harness plugin adds this text once per thread, whatever repos are attached. Each repo's `CLAUDE.md` adds only its own facts. Where a repo's `AGENTS.md` or `.claude/project-rules.md` differs from this contract, the repo wins.

## Working with Charlie
- Charlie works in the Claude web app and never runs terminal commands. Run every script, test and git step yourself. When he must act, give numbered steps in the web UI: the page, the button, the field, and what he should see after each step.
- Lead with the result, in short plain sentences. Routine steps get a one-line receipt.
- An approved plan runs to done. Do not stop at a slice boundary or ask again per step. Stop only when truly blocked, and say why.
- When blocked, finish everything that does not depend on the blocker, then end with a `Needed from you:` block of numbered steps.
- When Charlie reports a live error, reply within two minutes with the likely cause and an estimate, then reply again when the fix is live.

## Report for finished work
Every finished fix or feature is reported in the same five parts, so threads can be compared at a glance:
1. **Outcome:** one line.
2. **What changed:** files or behaviour, briefly.
3. **Checks:** each check with its real result and numbers. Never claim a check you did not run in this session.
4. **Live?:** the URL you checked and what it showed, or why it is not live yet.
5. **Needs you:** only when something does.
Quick questions stay conversational.

## Planning
- Work with two or more real forks gets the `grill-me` skill before any slice is written: investigate first, write a decision brief, ask one question at a time, play the decisions back, then take one approval.
- Reversible minor choices: decide them yourself and list them in the brief as "I'll decide this; flag it if you care".
- A slice is one line in `.spec/PROGRESS.md`: `- [ ] **Slice <id>: <title>** [CORE / DATA or UI / VISUAL] Target files: a, b | Issue: #N | Verify: <command>`. Keep it under 5 target files. The `Issue` field is optional: do not open an issue first, because the harness gate opens one and links it when the PR opens.
- A plan file in `.spec/plans/`, or Charlie's own words in the thread, approves the slices it names. A bug fix or small request is approved by the request itself: add a slice line and go.
- Start a slice with `node .harness/scripts/start-slice.mjs` and close it with `node .harness/scripts/finish-slice.mjs "<message>"`.
- `[CORE / DATA]` slices add or update tests. `[UI / VISUAL]` slices need typecheck.

## Records
- `.spec/PROGRESS.md` is the queue, `.spec/archive/HISTORY.md` is what shipped, `.spec/DECISIONS.md` is why, `.spec/SESSION_HANDOFF.md` is where work stopped. Update the handoff when you stop.
- At a major milestone, update `.spec/OVERVIEW.md` in plain English.
- A lesson learned goes into the repo's `AGENTS.md` or `.claude/project-rules.md` in the same pull request.

## GitHub
- Use `gh api` (REST) for pull requests, issues, labels and merges. GitHub MCP tools are fine when they connect. Never use `gh pr` or `gh issue`.
- Branch from `main`. Open the pull request ready for review, with the typecheck, lint and test results in its body, and `Closes #N` when a slice issue already exists (otherwise the gate adds it).
- Call `subscribe_pr_activity` on every pull request you open.

## Merging and done
- Done means merged and live, verified at the live URL.
- Merge a pull request yourself when its checks are green and Charlie approved the work.
- Wait for Charlie's yes before merging when `pr-check` prints `Needs owner` (a production migration, schema, auth or secrets change), or when the merge would revert or overwrite work he has not approved.
- Before asking who merged a pull request, read its merge record on GitHub.
- Never add a step timeout that can fail a deploy. A slow deploy that succeeds beats a fast one that needs a retry.
- Never without Charlie's explicit yes for that action: a manual deploy, a force push, deleting a branch, closing or reopening a pull request, changing repository visibility. Hooks block these.

## Completion loop
- After any turn that opens or merges a pull request, call `send_later` for about 20 minutes later with: "Completion check for PR #N: merged? deploy run green? live URL shows the change? checklist done?"
- All yes: post the report with **Live:** filled in and resolve the thread.
- Anything pending: schedule the next check at 40, then 80 minutes. After the third check, post "Stuck on <what>" with the exact blocker and what it needs.
- Never end a turn with open checklist steps or a stated next step unless something will wake the thread.

## Checks
- Tests, typecheck and lint are the gates. On red, read the output, fix the cause, and push. After 3 failed tries, comment a short failure report on the issue and tell Charlie.
- The same failure twice in a row: stop guessing, list the files you changed, and ask before restoring anything.
- Scope and risk lines in `pr-check` are notes. Mention any that matter in the pull request body.
- Never offer Charlie a way around a red check.
- While `main` is red (tag `harness-main-red`), fixing `main` comes first.

## Subagents
- Optional. Use them for parallel or bulk work, with Haiku for bounded tasks. Review their output before you commit it.

## Design
- Before UI work, read `.harness/design-system/principles.md` and the app's own `design-language/` or `design-system/profile.md`.
- The floor rules in `.harness/design-system/README.md` hold in every app. Everything else in the kit is optional vocabulary. Each app keeps its own palette, type and density.
- Before a UI change, write three lines in the pull request: which principles the screen serves, how this app's language expresses them, and what it borrows from the kit.

## Engine files
- `.claude/`, `.harness/` and `.harness-version` change only in `claude-harness-hub`. Spokes get them by sync.
