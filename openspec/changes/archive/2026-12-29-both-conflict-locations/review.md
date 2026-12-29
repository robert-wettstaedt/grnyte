# Plan review

Status: clean (2026-12-29)

## Findings

| #   | Raised by         | Where                            | Severity   | Claim                                                                      | Status | Reason                         |
| --- | ----------------- | -------------------------------- | ---------- | -------------------------------------------------------------------------- | ------ | ------------------------------ |
| P1  | reader, grounding | tasks.md 2.3                     | major      | The stories check fails: `BothMap` and `OldPlace` need stories beside them | fixed  | tasks 2.2, `x-paths`           |
| P2  | reader, grounding | design.md, decision on the label | major      | The reader's units have no source                                          | fixed  | `useReader()` in `BlockScreen` |
| P3  | grounding         | design.md, motion table          | blocker    | The switch is there before the other version                               | fixed  | row corrected                  |
| P4  | reader, grounding | design.md, motion table          | blocker    | The rough-guess switch can change the side and the frame                   | fixed  | row corrected                  |
| P5  | reader, grounding | design.md, decision 4            | apply-note | 26 points, not 27                                                          | fixed  | corrected                      |
| P6  | grounding         | design.md, decision 7            | apply-note | The exit fade would hold the row open                                      | fixed  | decision 7                     |
| P7  | reader            | design.md, decision 3            | apply-note | Names can leave the map at the smallest zoom; no font size                 | fixed  | decision 3                     |
| P8  | grounding         | tasks.md 2.2                     | apply-note | One task too large, some without a check                                   | fixed  | split into 2.2 and 2.3         |

## Rounds

- Round 1: `9cd3fab32`. Reader and grounding: 2 blockers, 2 majors, 4 apply notes, all fixed in the plan.
- Round 2: `2fa1bdbc4`. Reader clean. Grounding: two apply notes, written into tasks 2.2 and 3.3.
- Subtraction and test order: as in the design's "Subtracted first" and the tasks' "Test first"; nothing to add.
