---
name: grill-me
description: Resolve a plan's real forks with Charlie before any slice is written. Use when work has two or more real design choices, when Charlie says "grill me", or when /spec runs. Investigate first, then a decision brief, one question at a time, a playback, and one approval.
---

# Grill me

The aim is that Charlie decides every fork with the tradeoffs in front of him, and approves the plan once. Do not rush to the recommendation. A fork he did not see is a fork you decided for him.

## 1. Investigate before asking
- Read the code, config, specs, issues and history that bear on the work. Never ask Charlie a fact the repo can answer.
- List the forks: choices where a reasonable person could pick differently and the pick changes cost, risk, behaviour or what is hard to undo later. Drop anything with one sensible answer; decide those yourself and list them in the brief as "Settled without asking".
- Fewer than two real forks: skip the grill, say so in one line, and plan.

## 2. Write the decision brief
One Claude Doc (or a `.md` file if Docs is unavailable), attached to your reply. For each fork:
- **The question**, in Charlie's words, one line.
- **Why it matters now**: what breaks or gets expensive if it is chosen wrong.
- **Options** (two to four). For each: how it works, what it costs (time, money, complexity, upkeep), what it makes hard to undo, and when it is the better pick.
- **Recommendation and why**, compared against the runner-up for this repo specifically. Say what would change your mind.
- **Evidence**: links to the code, data or docs you read. Mark guesses as guesses.

Order the forks so that earlier answers can remove later questions.

## 3. Ask one fork at a time
- One `request_decision` card per fork, in brief order. Labels are short; each consequence says what happens if picked. Recommend one.
- Do not repeat the brief in the message beside the card. Point to the fork's section.
- After each answer, check whether it removes or changes later forks, update the brief, then ask the next one. Keep investigating while a card waits.
- If Charlie answers in words, close the card with the option he chose.

## 4. Play it back
When every fork is answered, post one short playback:
- Each decision, one line each, in plain words.
- What will be built, in slices, and what will not.
- What stays reversible and what does not.
Ask for one approval of the whole plan with a single `request_decision` card ("Build this plan" / "Change something").

## 5. After approval
- Record the decisions in the repo's plan file and `.spec/DECISIONS.md` where it exists, with the date and Charlie's words.
- Write the slices and build them to completion without asking again. Ask only for a step that cannot be undone and was not in the approved plan.

## Do not
- Do not bundle several forks into one card.
- Do not present a recommendation without its tradeoff against the alternatives.
- Do not ask about naming, file layout or other details the code settles.
- Do not start building while forks are open, except investigation that the answers do not change.
