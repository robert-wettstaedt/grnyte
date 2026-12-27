# Review

Status: clean (2026-12-27)

- Round 1: `a4c38fafd0e7ee6c4e8d22ed6dad4b56c8417938`
- Round 2: `145cf76ab44703e496c0a982f92076eff2242c29`, converged: its one major was the order of two checks

## Paraphrases, round 1

**What this proposes.** The native app gets a form at `/areas/<id>/edit` that changes an area's or sector's name and description, offline too. It opens from "Edit" in a new "More" menu on the open place, and the description is typed on its own page. It writes through the existing `areas.update`, whose schema, queue entry and `wasOf` move from the web to the shared package. Three pieces of the ascent form become shared form code. The iOS rule for the place's sheet changes so that a sheet already up stays under a form and none comes up over one.

**How the existing system works, per this plan.** A form's layout holds its values and its save, `FormScreen` draws the pages, and `saveQueued` stores the write on the device and waits briefly for the server. A row has a server number and a uuid. An edit sends `was`, the opening value of each changed field, and the server writes a field only while it still holds that value. After a refusal the device can briefly show the refused value as `pending`, and the web waits for the server's copy then. On iOS the place's sheet is drawn over every page, so a rule on the address decides whether it may stand.

## Paraphrases, round 2

**What this proposes.** As in round 1, with these additions: the menu's other entries say "not built yet", and on an iPhone the place's sheet slides away before the form comes and returns at its height afterwards. A sheet that already stands when a link opens a form stays under it.

**How the existing system works, per this plan.** As in round 1, with these additions: iOS drops a sheet that is asked for while another page still slides away, so `sheetUp` decides by address whether the sheet may stand and `turn.ts` makes one wait for the other. Android's pages cover the sheet.

## Findings

The claim table of round 1 had one contradiction (P2) and one gap (P4); every other claim held.

| #   | Raised by         | Where                        | Severity   | Claim                                                                                | Status     | Reason or evidence                                                           |
| --- | ----------------- | ---------------------------- | ---------- | ------------------------------------------------------------------------------------ | ---------- | ---------------------------------------------------------------------------- |
| P1  | reader, grounding | tasks 1.3                    | blocker    | The queue test cannot go red for a missing list entry                                | fixed      | The contract test is named, with the entry in neither list                   |
| P2  | grounding         | design, Guidelines           | blocker    | An editor does not always see Report                                                 | fixed      | Sentence corrected; still at least three entries                             |
| P3  | reader, grounding | .openspec.yaml               | major      | `feed/event/emit/` imports `changed`                                                 | fixed      | x-paths widened                                                              |
| P4  | reader, grounding | design, Permission, The menu | major      | `useReader` cannot say that access is still loading                                  | fixed      | `ready` flag, task 3.4                                                       |
| P5  | reader, grounding | design, Shared form code     | major      | The hook is bound to `guidebook` and does not read again when the connection changes | fixed      | Stream is an argument, connection reads again, checks in 2.1 and 3.5         |
| P6  | grounding         | tasks 1.4                    | major      | The newly read columns are not recorded                                              | fixed      | Task 3.11 names them and `schema.ts`                                         |
| P7  | reader            | design, Writing              | apply-note | Nothing changed, or a name too short: what the save answers                          | fixed      | Said, with a test each in 3.2                                                |
| P8  | reader            | tasks 2.3                    | apply-note | `stories.test.ts` not named; the 700 ms guard not mentioned                          | fixed      | Both in 2.3                                                                  |
| P9  | reader            | design                       | apply-note | Two open choices of the maintainer                                                   | fixed      | Both answered since: all menu entries; the sheet closes first and comes back |
| P10 | grounding         | tasks 1.1                    | apply-note | Callers stay, only the definitions go                                                | fixed      | Reworded                                                                     |
| P11 | reader            | tasks 3.4, 3.7               | major      | Both are verified through what a later task builds                                   | fixed      | The check by link moved to 3.5, the menu now comes before the sheet          |
| P12 | reader, grounding | design, The place's sheet    | apply-note | The wait must not start while the sheet stands, and a swipe may report no end        | apply-note | Under task 3.8                                                               |
