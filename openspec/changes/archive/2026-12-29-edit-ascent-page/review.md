# Plan review

Status: clean (2026-12-29)

Round 1: `95004247d9dca9730c24e974e7964f313c6b072b` (reader, grounding). No blockers, two majors, both about files missing in tasks.

Round 2: `7e0e0b6c5c09d96e7f9e95d1bdf6d2697fdb5b44` (reader, grounding). Clean, every fix confirmed, one apply note.

## Round 1, the reader's paraphrases

**What this proposes.** The native app gets a modal form at `/ascents/<id>/edit` that changes an ascent's type, grade, rating, date and notes, offline too. "Edit" on an ascent's row opens it, in a route's list and on the route's page; today that press only says "Not built yet". The page is shared with the form that logs an ascent: `AscentScreen`, `AscentFields` and `AscentNotes` stay common. `AscentSteps` provides a new ascent and the new `AscentEditSteps` an edited one, both with one shape of values. To allow this, the shared form body can show the conflict line and the route's card at once (`subtitle` and a new `about`), and the route form's `FieldPair` becomes a general `FieldCards`.

**How the existing system works, per this plan.** `readEditedAscent` and `saveAscent` (#1799) already read an ascent from the device and queue `ascents.update`. The save sends `was`, the opened value of each changed field. The server writes a field only while it still holds that value, and otherwise answers with a conflict naming the field. `useEditable` answers the row and whether there is a form (waiting, missing, denied, ready), `EditNotice` stands in when there is none, and `useEditForm` holds changes, conflicts and the save. The route's form already combines these parts and is the pattern to follow.

## Claims

All 29 claims about existing code hold. Not checked in the repository: that PowerSync applies one priority in one transaction (library behaviour).

## Findings

| #   | raised by         | file:line         | severity   | claim                                                                                       | status     | reason/evidence                                                      |
| --- | ----------------- | ----------------- | ---------- | ------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------- |
| #P1 | grounding         | tasks.md 1.2, 3.3 | major      | `stories.test.ts` fails without a story for `FieldCards` and an entry for `AscentEditSteps` | fixed      | Story in 1.2, `stories.test.ts` in 3.3                               |
| #P2 | grounding, reader | tasks.md 1.1      | major      | Typecheck fails: two callers still pass a card as `subtitle`                                | fixed      | Both move to `about` in 1.1                                          |
| #P3 | reader, grounding | tasks.md 2.1      | apply-note | The new `AscentValues` breaks the fields' types until group 3                               | fixed      | Said in 2.1                                                          |
| #P4 | grounding         | tasks.md 2.2, 3.6 | apply-note | No verification step; two edits in one task                                                 | fixed      | Added; split into 3.6 and 3.7                                        |
| #P5 | reader            | design.md         | apply-note | The other version's date can be later than the limit                                        | fixed      | The limit is the day the field shows, where that is later than today |
| #P6 | reader            | spec.md           | apply-note | The spec has no exception for a route that is not on the device                             | fixed      | Added                                                                |
| #P7 | grounding         | tasks.md 3.7      | apply-note | The check passes before any edit                                                            | apply-note | The check names what the file has to say                             |
