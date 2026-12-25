# Review

Status: clean (2026-12-25). Since then, while it was built: decision 1 caps the text size of the row.

## Rounds

1. Snapshot `1759d5cf`, reader and grounding. Both paraphrases match the intent. 1 blocker, 6 majors, 7 apply notes.
2. Snapshot `f177f0d7`, reader (fresh) and grounding. Both paraphrases match the intent. 1 blocker, 3 majors (one reopens P5), 4
   apply notes.
3. Snapshot `14549ef6`, reader (fresh) and grounding: clean, 2 apply notes, both fixed.

## Findings

| id  | raised by         | file:line                        | severity   | claim                                                                          | status   | reason                                                          |
| --- | ----------------- | -------------------------------- | ---------- | ------------------------------------------------------------------------------ | -------- | --------------------------------------------------------------- |
| P1  | grounding         | design.md:27                     | blocker    | React Native still exports a deprecated `Clipboard`                            | fixed    | the reason names it: deprecated, does not say whether it worked |
| P2  | reader, grounding | design.md:24                     | major      | the haptic must be in the press, its function is not named                     | fixed    | decision 3: `copied` in `feedback/haptics.ts`                   |
| P3  | reader            | design.md:45                     | major      | no table of the guideline pages read                                           | fixed    | "Guidelines read"                                               |
| P4  | reader, grounding | tasks.md:20                      | major      | a new native module needs an Android Release build that uses it                | fixed    | task 3.2                                                        |
| P5  | reader            | design.md:18                     | major      | the header contradicts `add-native-app` decision 33 and its spec               | fixed    | decision 2, task 3.1, spec                                      |
| P6  | reader, grounding | tasks.md:27                      | major      | decision 38 of task 10.10 asks for a Maestro flow                              | fixed    | non-goal, #1558                                                 |
| P7  | grounding         | tasks.md:14                      | major      | task 2.2 is more than one edit                                                 | fixed    | tasks 2.2 to 2.4, the sweep is last                             |
| P8  | reader, grounding | design.md:18                     | apply-note | does `coordinates` move or stay                                                | fixed    | it stays in `facts.ts`, exported                                |
| P9  | reader            | design.md:30                     | apply-note | `useAnnounce` is silent on a second copy                                       | fixed    | decision 3: after every copy                                    |
| P10 | reader            | tasks.md:14                      | apply-note | a story cannot show the copied state                                           | fixed    | the row takes `copied`                                          |
| P11 | reader            | tasks.md:12                      | apply-note | `apps/native/AGENTS.md` describes `handoff/`                                   | fixed    | task 2.4                                                        |
| P12 | reader            | design.md:15                     | apply-note | differences to the web app not listed                                          | fixed    | "Compared with the web app's page"                              |
| P13 | grounding         | proposal.md:36                   | apply-note | which specs hold the link and the header                                       | fixed    | "Modified Capabilities"                                         |
| P14 | grounding         | tasks.md:14                      | blocker    | there is no i18n lint                                                          | fixed    | the check is the sorted place and the typecheck                 |
| P15 | reader, grounding | add-native-app map-sheet spec:48 | major      | P5 reopened: map-sheet, decision 14 and the proposal still ask for a fact line | fixed    | all three amended, task 3.1 and the proposal name them          |
| P16 | grounding         | tasks.md:27                      | major      | an area does not list its parking spots                                        | fixed    | "with its area open"                                            |
| P17 | reader            | tasks.md:16                      | major      | two more modules break the limit of `body/`                                    | fixed    | `body/coordinates/`                                             |
| P18 | grounding         | design.md:31                     | apply-note | the module's boolean is always true, only a rejection tells                    | fixed    | decision 3                                                      |
| P19 | reader            | tasks.md:17                      | apply-note | `stories.test.ts` must list `PlaceCoordinates`                                 | fixed    | task 2.4                                                        |
| P20 | reader            | tasks.md:25                      | apply-note | a Release build refuses the local stack                                        | fixed    | task 3.2                                                        |
| P21 | reader            | tasks.md:23                      | apply-note | the header edits are in the snapshot already                                   | rejected | the task ticks with 10.10; the edits belong to it               |
| P22 | grounding         | design.md:14                     | apply-note | `body/` is not full, it has no room for two                                    | fixed    | reworded                                                        |
| P23 | reader            | add-native-app map-sheet spec:48 | apply-note | "It" now reads as the parking spot                                             | fixed    | sentences swapped                                               |
