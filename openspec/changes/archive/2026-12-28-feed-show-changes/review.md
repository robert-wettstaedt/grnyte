# Plan review

Status: clean (2026-12-28)

## Round 1, snapshot bab248607bee31ab87f1b6b8f4897296260db652

Reader: 0 blockers, 1 major, 9 notes. Grounding: 0 blockers, 2 majors, 6 notes. No claim about existing code was contradicted.

| #   | Finding                                                                                                     | Ruling                                                                              |
| --- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| P1  | One changed place among several rows would show no name                                                     | Accepted: every place carries its name, task 2.1 tests it                           |
| P2  | The motion table says a sync shows at once, but the reused rows move on every change of size                | Accepted: the owner chose the sheet, and the table is new                           |
| P3  | Tasks do not say which files are new                                                                        | Accepted                                                                            |
| P4  | The spoken form of a tag, a removed file and a merge is not defined                                         | Accepted: decision 3                                                                |
| P5  | Working the changes out on opening has no use while texts are left out                                      | Accepted: decision 1 works them out in `viewOf`                                     |
| P6  | Existing helpers are not named                                                                              | Accepted: decisions 3 and 4                                                         |
| P7  | A grade that has not arrived has no expected result                                                         | Accepted: decision 3, task 2.2                                                      |
| P8  | `FeedView` as the return type would break the generic callers of `viewOf`                                   | Accepted: decision 2                                                                |
| P9  | A deleted place would read as unnamed                                                                       | Accepted: decision 1, task 2.1                                                      |
| P10 | iOS hint of `ToggleRow`, a source link inside one element, a list left open while it goes, number of arrows | Settled by the sheet: no `ToggleRow` and no second arrow; decision 7 has the source |
| P11 | Guideline pages without links, no foldable and no second look at the web in the verification                | Accepted: design's table of pages, task 4.2                                         |

## Round 2, snapshot f13abc1c3fe28b12f1801d8fa2d7990176d6dcc5

Grounding: 0 blockers, 0 majors, 6 notes; every claim on the changed lines holds, one of them only for renames (P12). Reader: 0 blockers, 1 major, 3 notes. P1 to P11 confirmed, P9 reopened as P12. The only major sits on a fix of round 1 and is a detail of the implementation, so the review stops here.

What this proposes (reader): an entry about an edit gets a "Show changes" row at the end of its box, or as a box of its own. It opens the system sheet, where each changed place has a heading and each changed column its label, old value, arrow and new value. An edit shown as one line first opens into the entry. Texts, topos, positions and imports are left out, and an entry with nothing else has no button. Reading a stored name moves to `packages/shared`.

How the existing system works (reader): the device holds the old and new values, `changeViews` turns them into message keys and raw values, and each app formats them. `viewOf` builds an entry's view, which `withWishes` spreads. `RowsEntry` draws entries with rows, `PlainEntry` the rest, and `EditEntry` folds a quiet edit into one line. `ReactionBar` already keeps a sheet open inside a feed row.

| #   | Finding                                                             | Severity   | Ruling                                    |
| --- | ------------------------------------------------------------------- | ---------- | ----------------------------------------- |
| P12 | Only a rename stores a place's name, so a deleted one may have none | major      | apply-note, decision 1 and task 2.1       |
| P13 | A grade that has not arrived would be spoken as a gap               | apply-note | Task 2.2                                  |
| P14 | The role label has no module                                        | apply-note | Task 2.2                                  |
| P15 | The end of the list would lie below the home indicator              | apply-note | Task 3.1                                  |
| P16 | The button needs its own entering guard and its own motion          | apply-note | Task 3.2                                  |
| P17 | Tasks 3.1 to 3.3 have only stories as their check                   | apply-note | The app has no component runner; task 4.2 |
