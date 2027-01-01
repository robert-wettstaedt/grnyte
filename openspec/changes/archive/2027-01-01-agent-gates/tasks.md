# Tasks

## 1. Instructions and skills

- [x] 1.1 Add a Gates block near the top of AGENTS.md (look choice with effort/deviation and alternatives before UI; first iPhone + Android screenshot before review; hand back only with every task box ticked or an open one naming an issue or blocker; new issues only via `npm run issues:followup`, label only when waiting for a library release) and update the follow-up line to say never `gh issue create`.
- [x] 1.2 Add environment notes to AGENTS.md: DeviceHub.app replaced Simulator.app (no CLI); `idb` (`ui describe-all`, `ui tap`, `ui rotate`) and `hinge` (iPhone Duo poses, rotate, orient, screenshot) need no screen or Accessibility permission; `expo start` rewrites `apps/native/tsconfig.json`'s `include`, restore it before committing.
- [x] 1.3 In `.agents/skills/start-issue/SKILL.md`: add the Look step to Propose (design.md Look section: look, effort, deviation, alternatives, mockup, chosen option; stop for the user unless small and none), the hand-back gate for after implementation, and the first-screenshots precondition in step 9; verify the steps read in order.
- [x] 1.4 In `.agents/skills/review-loop/SKILL.md` plan mode Setup: refuse when the change alters visible UI and no Look decision is recorded; verify wording sits with the gate check.
- [x] 1.5 In `.agents/skills/grnyte-verify-native/SKILL.md`: point the iOS tooling section at `idb` and `hinge` where the simulator MCP tool is absent; verify the section reads cleanly with the simctl block below it.

## 2. Test

- [x] 2.1 Add `apps/native/src/tsconfig.test.ts`: read `../tsconfig.json`, assert `include` holds `.expo/types/**/*.ts` and `expo-env.d.ts`; see it fail with a temporarily removed entry, then pass.

## 3. Sweep

- [x] 3.1 Run prettier, eslint, `npm run test:run -w @grnyte/native` and the root sweep on the touched paths; all pass.
