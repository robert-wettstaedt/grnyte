# Proposal

## Why

In the #1926 session an agent broke four standing rules that lived only in the project brief: it built and
reviewed a look the user had not chosen, handed back with an open task, created an issue with
`gh issue create`, and asked for desktop permissions instead of using the installed CLI tools. The tsconfig
rewrite by `expo start` was also nearly committed.

## What Changes

- AGENTS.md: a Gates block at the top; the follow-up line says issues are only made with
  `npm run issues:followup`, and the label only when the issue waits for a library or records a workaround
  for its fault; environment notes on DeviceHub, `idb`, `hinge` and the tsconfig rewrite.
- `.agents/skills/start-issue`: a Look step in Propose, a hand-back gate for after implementation, and the
  first-screenshots precondition in step 9.
- `.agents/skills/review-loop`: plan mode refuses when visible UI changes and no Look decision is recorded.
- `.agents/skills/grnyte-verify-native`: the iOS tooling section names `idb` and `hinge` for sessions
  without the simulator MCP tool.
- `apps/native/src/tsconfig.test.ts`: keeps `.expo/types/**/*.ts` and `expo-env.d.ts` in the native
  tsconfig's `include`, so a rewrite fails `npm run test:run`.
- Not changed: globally installed skills (overwritten by `npx skills update`).

## Non-goals

- Editing the project brief itself (it is not in the repo).
- Changing product behaviour.

## Capabilities

### New Capabilities

- none (process and tooling only).

## Impact

AGENTS.md, two repo skills, one native Node test. No app behaviour change.
