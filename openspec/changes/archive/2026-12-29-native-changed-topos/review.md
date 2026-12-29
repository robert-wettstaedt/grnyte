# Plan review

Status: clean (2026-12-29)

## Round 1, snapshot ce62cf52b03edf70cc9b33e91d3553a5c51ae58f

Reader: 0 blockers, 1 major, 5 notes. Grounding: 0 blockers, 2 majors, 2 notes; no claim contradicted.

What this proposes (reader): The app's "Show changes" sheet starts to list a block's topo changes, the only kind it still leaves out. Each gets a row with the label "Topo" and the words for what happened (a photo action, or the lines drawn, redrawn and erased by route). Below the words stands the photo as it is now. After a line edit it carries the lines that edit left behind, solid, and the moved or erased ones dashed under them; after an added or replaced photo it carries today's lines. An edit that changed only a topo thereby gets a "Show changes" row. It is built by letting the route page's `TopoPicture` stand still, teaching the drawing a dashed line, and reading the block's topos from the device while the sheet is open.

How the existing system works (reader): The shared `changeViews` already turns a topo event into a caption, three lists of routes, an image and lines (a `ghost` being a line from before), but gives image and lines only if its caller passes the block's topos by id. The app passes none, and `changedIn` drops the kind through `UNLISTED`. `ChangeRow` draws a label with values beside it and, for a text or a position, a full-width child below; the rows mount only once the sheet was opened. The event names the block, and its decoded metadata names the topo, except for a reorder. `TopoPicture` is the route page's photo with lines, loading, missing and offline states inside a button; `draw.ts` prepares the lines and knows no dashes; `topoQuery.ts` reads a block's topos.

| #   | Finding                                                                                                                                     | Severity   | Ruling                                                                                                                                              |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | `ChangedTopo` has no story and `WithTopos` no `NO_LOOK` entry, so the check of 2.3 fails, and `stories.test.ts` is outside `x-paths` (both) | major      | Fixed: task 2.3, `x-paths`                                                                                                                          |
| P2  | A merge moves the topos to another block while the edits stay, so the photo is not found (grounding)                                        | major      | Fixed: decision 2, task 1.4                                                                                                                         |
| P3  | One read per line, 25 of the same for one block (reader)                                                                                    | apply-note | Fixed: decision 2, one read for the sheet                                                                                                           |
| P4  | `blockToposQuery` is not mentioned (reader)                                                                                                 | apply-note | Fixed: decision 2 says why not                                                                                                                      |
| P5  | The web draws no lines without the photo (reader)                                                                                           | apply-note | Fixed: listed as on purpose                                                                                                                         |
| P6  | A kept place has no size to keep, and a photo without a stored size changes its row's height (reader)                                       | apply-note | Fixed: decision 7, motion table                                                                                                                     |
| P7  | "Topo redrawn" is missing from the sentences (both)                                                                                         | apply-note | Fixed: proposal, task 1.3                                                                                                                           |
| P8  | `feed/change/` is over seven with its subfolders counted (grounding)                                                                        | apply-note | Holds, and did before: seven modules and two subfolders. Not fixed here, since moving merged files would hide the change; the pull request names it |

## Round 2, snapshot 01a0727598e86638e897e6e02c51ff81bd59b90e

Reader: 0 blockers, 0 majors, 1 note. Grounding: clean, 2 notes. P1 to P7 confirmed, P8 accepted.

What this proposes (reader): "Show changes" in the native feed starts to list topo changes, the last kind it leaves out, so an edit of a topo alone gets the row too. Each reads "Topo" with the words for what happened beside it. Below stands the photo as it is now: after a line edit with the lines that edit left and, dashed, the ones it moved or erased; after an added or replaced photo with today's lines. The sheet reads all named topos once, by topo id through the block that holds each today, so a merged block's photo is still found. `TopoPicture` learns to stand still without `onOpen`, the drawing learns a dashed `ghost` line, and the shared topo line carries its grade id; no message, server, sync or schema changes.

How the existing system works (reader): The shared `changeViews` already turns a topo event into a caption, routes, photo and lines. It gives photo and lines only when its context holds the topo by id, which the app never passes, and `changedIn` drops the kind through `UNLISTED`. The event sits on the block and its metadata names the topo (not for a reorder); a block merge moves the topos while the events stay. `ChangeRow` draws a label, values and an optional full-width child, mounted only once the sheet was opened. `TopoPicture` is the route page's photo inside a button, with loading, missing and offline states; `draw.ts` knows no dashed line; `toposIn`/`toposOf` read a block's topos.

| #   | Finding                                                            | Severity   | Ruling        |
| --- | ------------------------------------------------------------------ | ---------- | ------------- |
| P9  | A row that waits moves the rows below it (reader)                  | apply-note | Task 2.3, 3.4 |
| P10 | Lines are there from the start only with a stored size (grounding) | apply-note | Task 3.4      |
| P11 | A new photo can lack its stored size too (grounding)               | apply-note | Task 3.4      |
