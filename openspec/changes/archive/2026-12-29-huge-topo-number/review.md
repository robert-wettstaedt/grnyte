# Review

Status: clean (2026-12-29)

Round 1, snapshot 7b20c889a: reader and grounding. No finding changes the behaviour, the approach or the tasks.

| #   | raised by         | where               | severity   | claim                                                                          | status |
| --- | ----------------- | ------------------- | ---------- | ------------------------------------------------------------------------------ | ------ |
| P1  | grounding         | design.md, Context  | blocker    | one reader keeps an empty answer and draws nothing for it; wording only        | fixed  |
| P2  | reader            | tasks.md 1.1        | apply-note | no test pins the limit itself                                                  | fixed  |
| P3  | reader            | tasks.md 2.2        | apply-note | blank text has to stay accepted                                                | fixed  |
| P4  | reader, grounding | proposal.md, Impact | apply-note | a tab from before the deploy cannot redraw a stored huge line until it reloads | fixed  |
| P5  | reader            | proposal.md         | apply-note | a stored huge line still fails in builds without the change                    | fixed  |
| P6  | grounding         | tasks.md 2.2        | apply-note | run the existing suites that save lines too                                    | fixed  |
| P7  | grounding         | design.md           | apply-note | name the reads and the mutator                                                 | fixed  |

P1 was a wording fix without a second round. Subtract pass: the two `Number.isNaN` checks give way to the limit check,
which refuses `NaN` too. Nothing else to remove. Tests first: groups 1 and 2 each start with their failing test.
