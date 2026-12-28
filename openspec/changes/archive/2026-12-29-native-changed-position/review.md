# Plan review

Status: clean (2026-12-28)

## Round 1, snapshot fd6380d25bf4acde8ddfd7317edc23b87f198653

Reader: 0 blockers, 3 majors, 4 notes. Grounding: 1 blocker, 1 major, 3 notes.

What this proposes (reader): The "Show changes" sheet in the app's feed will also list a changed location of a block or a parking spot. The row says what happened as a value beside the label ("Moved 38 m, Approximate"). Below it, over the full width, is a still map with the current marker, a dashed outline of the old or removed spot, and a dashed line between them. Entries without coordinates show words only. An edit that changed only a location now gets the "Show changes" row.

How the existing system works (reader): The shared `changeViews` already turns a location change into a caption key, metres, an approximate flag and up to two points. The app's `changedIn` drops the kinds `location` and `topo`. `ChangeRow` draws a label with values beside it, or a full-width child below for a text, and only once the sheet was opened. For a new block, `BlockMap` measures itself and shows a MapLibre snapshot at fixed zoom 15 with the marker in the middle. `pictures.ts` keeps the finished snapshots.

| #   | Finding                                                                                                                    | Severity   | Ruling                                                 |
| --- | -------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------ |
| P1  | An added parking spot has its coordinates in `metadata` only, so it would say "Location updated" without a map (grounding) | blocker    | Fixed: decision 8, task 1.2, wider `x-paths`           |
| P2  | `frame.ts` would write `createView().fit` a second time (reader)                                                           | major      | Fixed: decision 4 builds on it                         |
| P3  | No limit on snapshots when a sheet has many moved blocks (reader)                                                          | major      | Fixed: decision 9 and a story with 25, measured in 3.2 |
| P4  | `StillMap` needs a story, and no task runs `stories.test.ts` (both)                                                        | major      | Fixed: tasks 2.1, 3.1                                  |
| P5  | The story of the sheet needs `withMedia` (reader)                                                                          | apply-note | Fixed: task 2.3                                        |
| P6  | The crossing is checked after the owner's first look (reader)                                                              | apply-note | Fixed: task 2.2                                        |
| P7  | The zoom numbers do not say whose count they are in (reader), and have no lower end (grounding)                            | apply-note | Fixed: decision 4, task 1.1                            |
| P8  | No spots before the box is measured (reader)                                                                               | apply-note | Fixed: decision 5                                      |
| P9  | At 4 metres the marks overlap (grounding)                                                                                  | apply-note | Fixed: decision 7                                      |
| P10 | Tasks 2.2, 2.3 and 2.5 have no check of their own (grounding)                                                              | apply-note | Fixed                                                  |

## Round 2, snapshot 3c79d6133e6d675ee61f451771120d57b9393a97

Reader: 0 blockers, 1 major, 1 note. Grounding: clean, 2 notes. P1 to P10 confirmed. The major sits on a fix of round 1 and adds a check only, so the review stops here.

What this proposes (reader): as in round 1, and one shared rule changes too, so an added parking spot says "Location set" and gets a map in the app and on the web.

How the existing system works (reader): as in round 1. Adding or removing a parking spot is an event of its own, with the coordinates in `metadata`. `line()` reads them for a removal but not for an addition. `createView().fit` already works out a center and zoom that keep a padding free.

| #   | Finding                                                                    | Severity   | Ruling                              |
| --- | -------------------------------------------------------------------------- | ---------- | ----------------------------------- |
| P11 | Nobody looks at the web's new map of an added parking spot (reader)        | major      | apply-note, task 3.3                |
| P12 | A limit on snapshots can block for good without a network (reader)         | apply-note | Task 3.2                            |
| P13 | `fit` starts a timer (grounding)                                           | apply-note | Task 1.3's note                     |
| P14 | The text of AREA-04a does not say "Location set" word for word (grounding) | apply-note | The text stays, the caption fits it |
