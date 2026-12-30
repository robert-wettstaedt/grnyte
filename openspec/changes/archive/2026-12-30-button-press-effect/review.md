# Plan review

Status: clean (2026-12-30)

One reviewer, reader and grounding in one, because the change is small. Snapshot: `99e7302762c6b03b458f86dd27e8334933493eda`. Its four majors were checked in the code and fixed in the plan before anything was built on them, so there was no second round.

## Findings

| #    | file:line               | severity   | claim                                                                     | status | reason or evidence            |
| ---- | ----------------------- | ---------- | ------------------------------------------------------------------------- | ------ | ----------------------------- |
| #P1  | tasks.md, 2.2           | major      | `EmojiCells` scrolls, so it needs the delay                               | fixed  | tasks 2.1                     |
| #P2  | design.md, CreditCorner | major      | With `hitSlop` a tap reaches the map below, and TalkBack's target shrinks | fixed  | `useRipple` in the words      |
| #P3  | EditEntry.tsx:90        | major      | The arrow's area goes with the tap, so Android shows no ripple            | fixed  | The area stays                |
| #P4  | design.md               | major      | The table of guidelines is missing                                        | fixed  | design.md, Guidelines         |
| #P5  | usePressEffect.ts:23    | apply-note | The alpha of 10 % multiplies with that of a color                         | fixed  | `ripple` brings its own alpha |
| #P6  | EditEntry.tsx:45        | apply-note | A press that ends by hand leaves the delay at 0                           | fixed  | Gone with #P3                 |
| #P7  | SourcePreview.tsx:37    | apply-note | Android has no glass, and the plan names no effect for it                 | fixed  | design.md, Where it differs   |
| #P8  | spec.md                 | apply-note | "At once" and 100 ms contradict each other                                | fixed  | spec.md                       |
| #P9  | tasks.md, 2.5           | apply-note | A fix for Expo UI's buttons lies outside `x-paths`                        | fixed  | Task 2.5                      |
| #P10 | design.md, useDim       | apply-note | Who uses it is not named                                                  | fixed  | design.md, The parts          |
