# Plan review

Status: clean (2026-12-28)

## Round 1, snapshot 66b2e941f7f209fb1cd03d3ffb25ec0916fe8433

Reader: 1 blocker, 1 major, 5 notes. Grounding: 0 blockers, 2 majors, 5 notes.

What this proposes (reader): the "Show changes" sheet also lists changed descriptions and notes, so an edit of a text alone gets the row too. A text shows at full width as one merged text, removed words struck through and added words on a violet wash. Long unchanged stretches are cut to "…". Added, removed and rewritten texts show whole. The shared comparison gets a cost limit, which also applies to the web. Positions and topos stay out.

How the existing system works (reader): the shared `changeViews` turns an edit's lines into views, for a text before, after and word `segments` from `diffWords`, with none when one side is empty. `changedIn` drops location, prose and topo, and builds views for every entry on every sync. `ChangesSheet` maps those views to `ChangeRow`. The web draws both texts whole when there are no segments.

| #   | Finding                                                                                                                        | Severity   | Ruling                                                                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------ | ---------- | -------------------------------------------------------------------------- |
| P1  | The limit is a number of edits, not a likeness: a rewritten text of ordinary length would show as a jumble (reader, grounding) | major      | Fixed: a rule for rewritten texts in the app, the limit is about time only |
| P2  | "A sync compares no texts" is wrong for an entry whose sheet was open once (reader; an apply note for grounding)               | blocker    | Fixed: decision 1 says so                                                  |
| P3  | `wishes.test.ts` reads `changed[].changes` and is outside `x-paths` (grounding)                                                | major      | Fixed: task 2.1, `x-paths`                                                 |
| P4  | The tint with an alpha is no valid color on Android as written (reader)                                                        | apply-note | Fixed: decision 5                                                          |
| P5  | `x-paths` lists a story no task uses, and not `ProseDiff.svelte`, whose comments become wrong (both)                           | apply-note | Fixed                                                                      |
| P6  | The web's tests are missing from 4.1 (both)                                                                                    | apply-note | Fixed                                                                      |
| P7  | `WideRow` has one user (reader)                                                                                                | apply-note | Fixed: no frame at all, the row's line wraps                               |
| P8  | Types between 2.1 and 3.2, and tasks without a check of their own (both)                                                       | apply-note | Fixed: 2.1 takes the types along, 3.1 and 3.2 end with the typecheck       |
| P9  | Longer texts that give up take about 61 ms, not 30 (grounding)                                                                 | apply-note | Fixed: decision 2, task 4.2 times 800 words too                            |

## Round 2, snapshot 55ba8bf9964f1f1c48eab88ff0b2f8feda37c864

Reader: 0 blockers, 2 majors, 2 notes. Grounding: 0 blockers, 1 major, 2 notes. P2 to P7 and P9 confirmed. The majors sit on the fixes of round 1 and are details of the implementation, so the review stops here.

What this proposes (reader): as in round 1, and a text of which less than a third stayed shows whole, as an added or removed one does. The shared comparison gives up beyond about 250 replaced words, on the web too.

How the existing system works (reader): as in round 1.

| #   | Finding                                                                                           | Severity   | Ruling                                                                             |
| --- | ------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------- |
| P10 | Measured against the longer text, a text that was only extended or cut counts as rewritten (both) | major      | apply-note, written into decision 4 and task 2.2: measured against the shorter one |
| P11 | `ChangesSheet.tsx` reads `changes` and changed only in 3.2 (both)                                 | major      | apply-note, task 2.1                                                               |
| P12 | "In the measurement above" is not in the table (reader)                                           | apply-note | Decision 2                                                                         |
| P13 | `line` is a color in `ChangeRow` already (reader)                                                 | apply-note | Decision 1                                                                         |
| P14 | Nobody looks at the web for a very large edit (grounding)                                         | apply-note | Task 4.2                                                                           |
