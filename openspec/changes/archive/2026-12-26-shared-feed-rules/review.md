# Plan review

Status: clean (2026-12-25)

Rounds cover `shared-event-metadata`, `shared-event-types` (cut out of this change after round 1) and
`shared-feed-rules` together.

- Round 1: `2772fdc7392d378f58567c1891a99cd8c4aa4a5e`
- Round 2: `e56019a537aa6037a1832ccde30776983a51b5fa`
- Round 3: `8ca444817fa0550c600da3b2bcb68cf1ea2fa5ad`. Reader clean; the one major left sat on a fix of round 2 and is a
  matter of wording, so the review converged.

## Findings

| #   | Raised by         | Where                 | Severity   | Claim                                                                                    | Status     | Reason or evidence                                                     |
| --- | ----------------- | --------------------- | ---------- | ---------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------- |
| P1  | grounding         | proposal, Impact      | blocker    | 42 to 46 files, not 35                                                                   | fixed      | Cut in two: `shared-event-types` (about 33) and this change (about 31) |
| P2  | grounding         | design, Context       | blocker    | "Five places" misses Zero's row types and `AscentType`; "55 files" is the module's count | fixed      | Context lists every tie; the count names the module                    |
| P3  | grounding, reader | tasks 1 and 2         | major      | The order does not compile and the tests do not show it                                  | fixed      | Types first, and "the library passes" includes its typecheck           |
| P4  | grounding, reader | tasks 3.3             | major      | The web's Stryker entry cannot name the new place                                        | fixed      | The entry goes, the shared run is checked (4.3)                        |
| P5  | grounding, reader | design 5              | major      | Not every unit test can move, and some rules have none                                   | fixed      | Table per test in design 5; new tests named in the tasks               |
| P6  | reader            | design 3, tasks 3.1   | major      | An import whose newest event is an update would gain "Show changes"                      | fixed      | A batch gets an empty list, with a test seen red                       |
| P7  | reader, grounding | tasks 4.1, `x-paths`  | major      | The fallow baselines name the moved files                                                | fixed      | Design 6, both files in `x-paths`                                      |
| P8  | reader, grounding | design 1 and 2        | apply-note | `mediaWord`, `Author`, `climbedAt`, `bunnyStreamFk` have no place                        | fixed      | Table and field list in design 1 and 2                                 |
| P9  | reader            | design 2              | apply-note | Callers that pass `row` must name `EventEntity`                                          | fixed      | Named in design 2                                                      |
| P10 | reader            | design 1              | apply-note | `$schema` is a key of the catalogue                                                      | fixed      | Left out in design 1                                                   |
| P11 | grounding         | design 5              | apply-note | Builders need the `*.harness.ts` name                                                    | fixed      | Design 5                                                               |
| P12 | grounding         | `x-paths`             | apply-note | The gate fails a branch that carries another change's folder                             | apply-note | Each folder is committed with its own pull request                     |
| P13 | reader            | tasks 3.3             | apply-note | `CONTEXT.md` names `ChangeKind`'s file too                                               | fixed      | Task 3.4                                                               |
| P14 | grounding         | both proposals, tasks | nit        | Import script's name, the entity row and the route are missing                           | fixed      | Both named                                                             |
| P15 | grounding, reader | types design, Context | blocker    | The library exports no `AscentType`                                                      | fixed      | Tie dropped there; written out in `item.ts` here                       |
| P16 | grounding, reader | types tasks 1.4       | major      | A column taken out cannot turn the check red                                             | fixed      | A misspelled one does                                                  |
| P17 | reader            | design 5, tasks 4.3   | major      | The moved `cardView.test.ts` fails in the shared Stryker run (P4 reopened)               | fixed      | The shared package gets its own exclusion, 3.4 and 4.3                 |
| P18 | grounding, reader | tasks 2.1             | apply-note | `group()` needs a type of 2.2, and both builders keep a web half                         | fixed      | 2.1, 2.2, design 5                                                     |
| P19 | grounding         | tasks 3.1, 3.2        | apply-note | `change.ts` must follow in 3.1; 3.2 has no check                                         | fixed      | Both tasks                                                             |
| P20 | reader            | design 2              | apply-note | Where `EventEntity` lives                                                                | fixed      | Design 2                                                               |
| P21 | grounding, reader | types tasks 1.5       | apply-note | A comment in `seed-volume.ts` escapes the search                                         | fixed      | 1.5 searches the whole web app                                         |
| P22 | reader            | types `x-paths`       | nit        | `CONTEXT.md` is not edited there                                                         | fixed      | Taken out                                                              |
| P23 | grounding         | types tasks 1.5       | major      | The search over the whole web app can never be empty (P21 reopened)                      | fixed      | Only the comment is named                                              |
| P24 | grounding         | tasks 3.4             | apply-note | `lint:unused` may report the new Stryker config                                          | apply-note | Under 3.4                                                              |
| P25 | reader            | design 5              | nit        | The two web halves were in the wrong order                                               | fixed      | Design 5                                                               |
