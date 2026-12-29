# Review

Status: clean (2026-12-29)

Round 1, snapshot 2ae0b3de2: reader and grounding. Round 2, snapshot e4658fe02: the same, all rows confirmed but P1 and P5.

| #   | raised by         | where                | severity   | claim                                                                                                                   | status   |
| --- | ----------------- | -------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------- | -------- |
| P1  | reader, grounding | design.md, Decisions | blocker    | `M,` is a point too, so 2,000 characters hold 667 points, not 400                                                       | fixed    |
| P2  | reader, grounding | spec.md, server      | major      | a line of spaces of any length is still stored                                                                          | fixed    |
| P3  | reader, grounding | tasks.md             | major      | no task for the query of the longest line in production                                                                 | fixed    |
| P4  | reader            | tasks.md 2.1         | apply-note | the shape of the line at the limit is not named                                                                         | fixed    |
| P5  | reader            | design.md, Risks     | apply-note | a refused line of over 117 points is lost from the editor, not only refused                                             | fixed    |
| P6  | reader            | tasks.md 1.1         | apply-note | the case at exactly the limit has to be seen red too                                                                    | fixed    |
| P7  | grounding         | tasks.md 2.2         | apply-note | say why a story replaces the running app                                                                                | fixed    |
| P8  | grounding         | edit.server.ts       | apply-note | a stored long text is copied into feed rows by later saves of its topo; readers drop it, as other unreadable text today | accepted |
| P9  | reader, grounding | design.md, Decisions | blocker    | a line that moves holds 571 points, not 500 (`L, L,1`); still below the 600 that were drawn                             | fixed    |
| P10 | grounding         | design.md, Risks     | apply-note | the editor keeps a refused drawing; only one queued by an older tab is lost                                             | fixed    |

P9 was a wording fix of one number without a third round. Subtract pass: nothing to remove, the check replaces the
`trim` in the schema. Tests first: group 1 starts with its failing tests.

After the code review: the limit went from 2,000 to 1,000 characters, because a dashed line within 2,000 characters still
blocked the feed. Same approach, same tasks.
