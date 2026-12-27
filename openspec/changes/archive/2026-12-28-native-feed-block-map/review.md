# Plan review

Status: clean (2026-12-27)

## Rounds

Round 1 at 9234fb407: reader and grounding. 1 blocker, 1 major, both about being offline.

Round 2 at 6e74d7cd7: a new reader and grounding. Clean, three apply notes.

## Findings

| #   | raised by         | artifact                       | severity   | claim                                                                                                     | status | reason                                                |
| --- | ----------------- | ------------------------------ | ---------- | --------------------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------- |
| P1  | grounding, reader | design, decision 3; tasks 4.5  | blocker    | A snapshot is dead after its first failed tile, MapLibre does not finish it later, and nothing asks again | fixed  | Finished pictures only are kept, `attempt` asks again |
| P2  | grounding, reader | proposal, non-goals and impact | major      | A picture may not be drawn after a restart without a network, because expired tiles are asked for again   | fixed  | Not promised any more                                 |
| P3  | grounding, reader | design, motion                 | apply-note | A cache of promises cannot show a picture at once                                                         | fixed  | `load` in a layout effect                             |
| P4  | grounding, reader | tasks 2.2, 3.2                 | apply-note | `BlockMap` and `CreditText` need stories of their own                                                     | fixed  |                                                       |
| P5  | reader            | tasks 3.1                      | apply-note | The test cannot load MapLibre                                                                             | fixed  | `pictures.ts` takes the call as a parameter           |
| P6  | grounding         | tasks 2.1, 2.2, 3.2, 3.3       | apply-note | Modified files and checks not named                                                                       | fixed  |                                                       |
| P7  | grounding         | design, risks                  | apply-note | iOS may draw a credit box of its own                                                                      | fixed  | Named, looked at in 4.2                               |
| P8  | grounding         | design, decision 3             | apply-note | A tile that fails while the sync stays connected is not asked for again                                   | fixed  | Named under risks                                     |
| P9  | grounding         | design, decision 3             | apply-note | `attempt` changes, but is not always a new value                                                          | fixed  | Worded so                                             |
| P10 | reader            | design, motion                 | apply-note | A kept picture waits for the width                                                                        | fixed  | Named under risks, seen for two or three frames       |
