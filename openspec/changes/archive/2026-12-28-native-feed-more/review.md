# Plan review

Status: clean (2026-12-28, after two rounds)

## Round 1

Snapshot: ca55f46643155a4b82b71437be2322c4963e3b1e

| #   | raised by         | file:line                        | severity   | claim                                                                                                                                                                                             | status | reason                                                                         |
| --- | ----------------- | -------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------ |
| P1  | both              | design.md Risks                  | major      | the list bringing the line back into view has no mechanism and no task                                                                                                                            | fixed  | the promise is gone; the systems' groups do not scroll either; recorded in 5.2 |
| P2  | both              | tasks.md 2.2                     | major      | the named tests do not reach `useFeed` or `cardOf`                                                                                                                                                | fixed  | one function `viewOf` for both, with a test                                    |
| P3  | reader            | design.md decision 2             | major      | an open entry that the list unmounts comes back shorter                                                                                                                                           | fixed  | accepted in Risks as for a climb in #1578, with a check in 5.3                 |
| P4  | grounding, reader | design.md Motion, Risks          | apply-note | interrupted fades, a sync in a closed box, a fade that is over before it shows                                                                                                                    | fixed  | rows and risk reworded                                                         |
| P5  | grounding, reader | design.md, proposal.md, tasks.md | apply-note | `Collapsible` not named, "stays as it is" not literal, indent of the line, the comment in `card.ts`, "claim" not explained, references to unmerged work, 3.3 too large, order for a screen reader | fixed  |                                                                                |
| P6  | grounding         | merge order with #1579           | apply-note | its rows would show all places without a cut                                                                                                                                                      | fixed  | in Risks                                                                       |
| P7  | reader            | design.md decision 1             | apply-note | all rows of a large burst are built                                                                                                                                                               | fixed  | in Risks                                                                       |

Paraphrases: the reader's matched the intent.

## Round 2

Snapshot: d15ef1f3660c3fd2e45e57603959caf8e2459a10

Clean: no blocker and no major. P1 to P3, P6 and P7 confirmed. P4 and P5 reopened as apply-notes and fixed afterwards: the motion table now says what a second tap and a sync do,
the spring fade names its place, and task 3.4 names `AscentEntry.tsx`.
