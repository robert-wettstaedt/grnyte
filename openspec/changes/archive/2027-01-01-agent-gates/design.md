# Design

## Context

Rules for agents live in the project brief (outside the repo) and in AGENTS.md (repo). The skills in
`.agents/skills/` step an agent through the workflow; the global skills (openspec-*, claude-code-imports)
are overwritten by `npx skills update` and are not edited here. `npm run test:run -w @grnyte/native` runs
every `src/**/*.test.ts`, so a tsconfig assertion there is a local check on every test run.

## Decisions

- Put the gates where an agent reads before acting: a "Gates" block near the top of AGENTS.md (read by every
  session), the Look step in `start-issue` step 5, the hand-back and screenshot preconditions in steps 8-9,
  and the refusal in `review-loop` plan Setup.
- Turn the tsconfig footgun into a test (`apps/native/src/tsconfig.test.ts`) reading
  `../tsconfig.json`'s `include` for `.expo/types/**/*.ts` and `expo-env.d.ts`, because prose did not stop
  it twice.
- No Look check in `issues:gate`: the UI-path heuristic would be fragile and gate runs on every issue;
  the skill and AGENTS.md carry the rule.

## Migration Plan

None.
