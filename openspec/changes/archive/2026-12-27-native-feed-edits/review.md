# Plan review

Status: clean (2026-12-27)

## Rounds

Round 1 at 2dbe7c247: reader and grounding. 1 blocker (a sentence about the web), 5 majors.

Round 2 at fe5948ced: a new reader and grounding. 1 major, on a fix of round 1 and implementation-level, so an apply note (convergence stop).

## Findings

| #   | raised by         | artifact                  | severity   | claim                                                                                   | status     | reason                                  |
| --- | ----------------- | ------------------------- | ---------- | --------------------------------------------------------------------------------------- | ---------- | --------------------------------------- |
| P1  | grounding, reader | design, differences       | blocker    | On the web an edit the reader opened stays full too                                     | fixed      | The row names the one case that differs |
| P2  | grounding, reader | design, decision 1        | major      | `quiet` by tier alone lags behind an unsaved reaction, and no story can show the change | fixed      | `isQuiet` counts chips, own test        |
| P3  | grounding, reader | tasks 2.3                 | major      | An eighth folder in `feed/`                                                             | fixed      | Decision 5                              |
| P4  | reader            | design, decision 4        | major      | The sentence wraps anew when the arrow goes                                             | fixed      | The room stays (`edit`, `closes`)       |
| P5  | reader, grounding | design, decision 5        | major      | Focus is sent to an invisible element, and no ref leads there                           | fixed      | One button that stays, no focus to move |
| P6  | reader            | proposal                  | apply-note | An older event gives the entry a new id, and it closes                                  | accepted   | Non-goal names it                       |
| P7  | reader            | design, motion            | apply-note | The entry lies over those below while they move                                         | fixed      | Decision 6                              |
| P8  | reader            | proposal                  | apply-note | Edits of several places offer no way to react                                           | fixed      | Said in proposal and decision 2         |
| P9  | reader            | design, context           | apply-note | The edit of a file on an ascent                                                         | fixed      | Decision 2, a story                     |
| P10 | grounding         | tasks 1.1                 | apply-note | The test is green before the edit without `compact`                                     | fixed      | Task 1.1                                |
| P11 | grounding         | design, decisions 3 and 4 | apply-note | 48 on Android, the arrow's middle, `shown`, the loading bar's size                      | fixed      | Decisions 3 and 4                       |
| P12 | grounding         | tasks 2.3                 | apply-note | Too much for one task                                                                   | fixed      | 2.2 and 2.4                             |
| P13 | grounding         | tasks 2.1                 | major      | `Sentence` needs a story once it moves                                                  | apply-note | Task 2.1                                |
| P14 | reader            | design, motion            | apply-note | Nobody owns the line between entries while one opens                                    | apply-note | Decision 6, task 2.4                    |
| P15 | reader            | tasks 3.3, 3.4            | apply-note | The way of a screen reader into the opened entry, and the ripple, are not checked       | apply-note | Tasks 3.3 and 3.4                       |
| P16 | both              | design, differences       | apply-note | Points to the wrong decision                                                            | fixed      |                                         |
