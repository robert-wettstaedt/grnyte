# Plan review

Status: clean (2027-01-01)

After this review the fields' own "no value yet" state (design D5, tasks group 5) went to #1989, as the plan asked for past
40 files. What was group 6 is group 5 now.

## Round 1

Snapshot `29f789dbcb9d87fb436d0fb8d78f0f93766df651`. 2 blockers, 4 major, 12 apply-notes.

**What this proposes.** After a save the server accepted, the native edit forms (area, block, route, ascent) and "Move on
the map" open at once with the device's values. They no longer wait for the synced copy. After a refused save they still
wait. To tell the two apart, a new local-only table `refused_rows` keeps the names of rows that a refusal left with
refused values, until the row is next edited on top of a synced copy. Forms stop inventing empty values before their row
is read, and every field type gets a "no value yet" state. For now that state is visible only in Storybook.

**How the existing system works, per this plan.** Each local edit marks its row `pending`, and only the server's synced
copy clears that. `awaitsServer` makes a form wait when the device is online, the row is pending and no queued write
names it, so it cannot tell accepted from refused. The uploader marks refusals in `queued_rows` but empties that table
once the queue drains, which is before PowerSync can bring the server's copy. `write_outcomes` loses a refusal once it is
read or dismissed. `useEditForm` takes a `seed`, which the forms fill with invented empty values until the row is read.

Claims: all hold, except that Compose has `enabled` for every control (contradicted, P13), that a text page can be opened
by a link (contradicted, P1), and the harness (missing, P7).

## Round 2

Snapshot `58e69e41f0064ade16a03f0e23175d5a5535f6f9`. No blocker, 3 major, 5 apply-notes. P1 to P18 confirmed.

**What this proposes.** After a save the server accepted, the native edit forms (area, block, route, ascent) and "Move on
the map" open at once with the values on the device. After a refused save they still wait for the server's copy. A new
local-only table, `refused_rows`, records which rows a refusal left with refused values. A name leaves it when its row is
next edited on top of a synced copy, or when its create is queued again. Forms also stop inventing empty values before
their row is read, and field props get a typed "no value yet" state, seen only in Storybook for now. The wait is measured
before and after with a scratch harness that is never committed.

**How the existing system works, per this plan.** Every local edit sets `pending` on its row, and only the server's copy
clears it. `awaitsServer` makes a form wait when the device is online, the row is pending and no queued write names it, so
accepted and refused look the same. The uploader marks refusals in `queued_rows`, but empties that table once the queue
drains, which is before PowerSync can bring the copy. `write_outcomes` loses a refusal once it is read or dismissed.
`useEditForm` takes a `seed`, which the forms fill with invented empty values until the row arrives. Text fields are
uncontrolled and are rewritten only when their `version` changes.

Claims in the diff: all hold.

## Round 3

Snapshot `8c4325aa0ed357d1bcf00b9371e71346ef88da75`. Clean: no blocker, no major, 2 apply-notes. P19 to P26 confirmed, all
claims in the diff hold. The fresh reader's two paraphrases match those of round 2.

## Findings

| #   | raised by         | file                         | severity   | claim                                                                          | status     | reason/evidence                                                                                   |
| --- | ----------------- | ---------------------------- | ---------- | ------------------------------------------------------------------------------ | ---------- | ------------------------------------------------------------------------------------------------- |
| P1  | reader, grounding | design D4; native-forms spec | blocker    | Later pages are not reachable by a link                                        | fixed      | `+native-intent.ts` confirmed. Scenario and behaviour dropped, pages change only as the type asks |
| P2  | reader            | design D5                    | major      | `Omit`/`Pick` lose the union                                                   | fixed      | `Held` is intersected last, type test in 5.1                                                      |
| P3  | reader, grounding | design D5                    | major      | The version path does not write an arriving text                               | fixed      | `useVersion.ts` confirmed. Own version while waiting, red test in 5.2                             |
| P4  | reader            | tasks 4.1                    | major      | No described way to run the central test                                       | fixed      | D4 says what is drawn in jsdom and what it does not show                                          |
| P5  | reader, grounding | design D2                    | apply-note | A create made again leaves `ascents:<uuid>`                                    | fixed      | `enqueue` clears every spelling, scenario added                                                   |
| P6  | reader, grounding | .openspec.yaml               | apply-note | `x-paths` miss the shared entities                                             | fixed      | Added                                                                                             |
| P7  | reader, grounding | tasks 1.1                    | major      | The harness is not planned                                                     | fixed      | Measurement section names its files, home and removal                                             |
| P8  | reader            | design D4                    | apply-note | `FormWaiting` is the wrong notice on later pages                               | fixed      | Falls away with P1                                                                                |
| P9  | reader            | design D3                    | apply-note | Ascent values and the real native read are missing                             | fixed      | Two halves of tests                                                                               |
| P10 | reader            | design D5                    | apply-note | Switch, choice, menu and own-prop fields undecided                             | fixed      | Listed in D5 and 5.3 to 5.7                                                                       |
| P11 | reader            | design Look                  | apply-note | No research for the new state                                                  | fixed      | No screen shows it; the next change brings look and research                                      |
| P12 | reader            | offline-edits spec           | apply-note | Accepted create not covered                                                    | fixed      | Scenario added                                                                                    |
| P13 | grounding         | design D5                    | blocker    | Compose has no `enabled` for pressable rows                                    | fixed      | Corrected; the row leaves `clickable` out, TalkBack reads the label                               |
| P14 | grounding         | design D2                    | apply-note | A partial sync clears `pending` before the lists arrive                        | fixed      | Named in the risks                                                                                |
| P15 | grounding         | design D1                    | apply-note | Order of the two reads                                                         | fixed      | Queue first, refusals after                                                                       |
| P16 | grounding         | design D1                    | apply-note | Two kept refusals of one row can give a false conflict                         | fixed      | Named in the risks, accepted                                                                      |
| P17 | grounding         | tasks 4.3                    | apply-note | The block's map page is missing                                                | fixed      | Added                                                                                             |
| P18 | grounding         | tasks                        | apply-note | Tasks without a check of their own, order of 6.x                               | fixed      | Checks added, documents before the sweep                                                          |
| P19 | reader, grounding | design D3                    | major      | The native test changes another field, so it compares nothing                  | fixed      | The same field is saved twice; expected is what the server stored                                 |
| P20 | reader            | design D5                    | major      | A waiting location shows no label                                              | fixed      | One labelled row                                                                                  |
| P21 | reader            | design D5                    | major      | Choice, menu and switch get a state no form draws                              | fixed      | They keep a plain value. The issue asks for the forms' fields, not for these                      |
| P22 | reader, grounding | tasks 3.1                    | apply-note | The restart scenario is in no task                                             | fixed      | Added to 2.1                                                                                      |
| P23 | reader, grounding | design Look                  | apply-note | The arriving text fades, the table says it does not                            | fixed      | Written without the fade                                                                          |
| P24 | reader            | design D5                    | apply-note | The number field keeps its own text                                            | fixed      | Same rule, tested in 5.2                                                                          |
| P25 | reader            | design Measurement           | apply-note | The issue comment could hold addresses                                         | fixed      | The comment leaves them out                                                                       |
| P26 | reader            | tasks 4.1                    | apply-note | `BlockMove` has no context and waits already                                   | fixed      | Said in D4 and 4.1                                                                                |
| P27 | reader            | tasks 3.3                    | apply-note | An emptied description is NULL on the server and `''` in the form              | apply-note | Under task 3.3                                                                                    |
| P28 | reader            | tasks 5.6                    | apply-note | The location cannot keep its height, and `first` has to skip the waiting value | apply-note | Under task 5.6                                                                                    |
