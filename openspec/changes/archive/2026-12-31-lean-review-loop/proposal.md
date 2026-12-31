# Proposal

## Why

An analysis of ten days of agent sessions showed that most usage is context that is stored and read again
with every step. In the review loop two things cost usage without finding faults: every reviewer is asked
again in every round, and every reviewer starts with all tools, connector instructions and skill descriptions of
the session.

The second reviewer that `/code-review` starts inside the `code` reviewer looked like a third. Repeats of three
earlier reviews without it found again 3 of 11 major findings, and at high effort 4 of 9 on two of them. So it
stays.

## What Changes

- `.claude/agents/`: two reviewer agents with only the tools they need, one that reads and one that drives
  the app. Neither can start agents.
- `.agents/skills/review-loop`: spawns these agents for thermo, plan and driving. From round 2 only the reviewers with something left to check are asked again.
- The text of `.agents/skills/review-loop` is cut by about 40 %: repeated rules, reasons and the unused `+fresh` flag go.
  After a clean round without an open decision the session goes on with its next step instead of handing back.

## Non-goals

- The `code` reviewer: it keeps `/code-review` and its second reader.
- The model of a reviewer, the severity rules, the round limits, plan mode's rounds.
- Product code, routes, tables and entity modules: none are touched, and nothing is client-breaking.

## Capabilities

### New Capabilities

- none (process and tooling only).

## Impact

Two agent files and one repo skill. No app behaviour change.
