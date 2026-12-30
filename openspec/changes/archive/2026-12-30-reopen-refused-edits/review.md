# Plan review

Status: clean (2026-12-30)

Amended in the code review: design 2b, with its scenario and task 2.1b.

Round 1: `64011cacbedb4bc9241f17e1618528a8f5da4219` (reader, grounding). One blocker, three majors.
Round 2: `1ecfffa960a118283f1121c33c35c6a319a0afbf` (a fresh reader, grounding). No blocker, two majors, both on the fixes of round 1 and fixed in the wording: converged.

## Round 1, the reader's paraphrases

**What this proposes.** The notice of a refused offline edit of an area, block or route gets "Open". It opens the normal edit form with the refused values and the reason, and "Edit" on the place does the same while the refusal is kept. Tags and first ascensionists return only as the person's own additions and removals, laid on the current lists. A field someone else changed first shows the existing choice between both versions. Saving clears the notice; leaving keeps it. Copy stays only where there is no Open: the place is gone, or the right to edit is lost.

**How the existing system works, per this plan.** Refusals live in the device-only table `write_outcomes`. `readRefusals` groups them and gives each its args, conflicts and form address. `was` in a write names the changed fields with the values they replaced. Ascents already have the whole path. `restored` answers the values shown, the seed the save replaces, and the choices; on a row with `pending` 1, `beforeWrites` takes the refused values back for the seed. Areas and blocks share `EditSteps`; routes have `RouteSteps`. Both already use `useEditForm` and `useEditable`.

## Round 2, the reader's paraphrases

**What this proposes.** When the server refuses an offline edit of an area, block or route, the native notice gets "Open", as ascents already have. "Open", or "Edit" on the place, shows the edit form with the refused values, the reason, and a choice between versions for fields in conflict. Tags and first ascensionists come back only as the person's own additions and removals, laid on the current lists. Saving clears the notice and leaving keeps it. An edit refused for a missing right keeps "Copy" and gets no "Open".

**How the existing system works, per this plan.** A refusal sits in the device-only table `write_outcomes`. `readRefusals` groups the refused writes with their queued args, conflicts and form address, and `was` names the changed fields with the values they replaced. The ascent form finds its edit with `keptEdit` and gets `values`, `seed` and `choices` from `restored`. It saves through `saveAgain` and shows the reason with `useReopened`. A `pending` row can still show the refused value, so `beforeWrites` takes that back for the seed. Areas and blocks share `EditSteps`, routes have `RouteSteps`, and both use `useEditForm` and `useEditable`.

## Claims, round 1

Every claim about existing code holds except three: locations are compared by their JSON (#P1), `form_noPermission` means that the form would not open (#P2, false for a new ascent), and `editSeed.test.ts` reaches the moved function (#P6).

## Findings

| #   | raised by         | file:line                                   | severity   | claim                                                                                                                       | status   | reason                                                           |
| --- | ----------------- | ------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------- |
| P1  | reader, grounding | design.md:81                                | blocker    | `beforeWrites` and `restored` compare with `changed`, for which any two locations are the same                              | fixed    | `differs`, decision 4, tasks 1.2 and 2.1                         |
| P2  | reader, grounding | design.md:86                                | major      | The rule for `form_noPermission` also takes Open from a new ascent                                                          | fixed    | edits only, decision 5, task 4.1                                 |
| P3  | reader, grounding | design.md:89                                | major      | A refused tag that the region has removed is shown and then dropped by the server without a word                            | fixed    | left out from the start, decision 6; the former task 3.3 is gone |
| P4  | reader            | proposal.md:33                              | major      | Main specs of the three forms contradict the change                                                                         | fixed    | deltas for all three                                             |
| P5  | reader, grounding | tasks.md:24                                 | apply-note | The parser of the message exists in `sync/refusal.ts`, outside `x-paths`                                                    | fixed    | in `x-paths`, task 4.1                                           |
| P6  | grounding         | tasks.md:7                                  | apply-note | `editSeed.test.ts` never calls `restoreList`                                                                                | fixed    | task 1.1 names the page's test                                   |
| P7  | reader            | tasks.md:18                                 | apply-note | A new test in `forms/edit/` goes past seven modules                                                                         | fixed    | `forms/refused/withRefused.test.ts`                              |
| P8  | grounding         | tasks.md:18                                 | apply-note | `editedArea.test.ts` breaks with the whole row                                                                              | fixed    | task 3.1                                                         |
| P9  | grounding         | tasks.md:33                                 | apply-note | Nothing drives the web app, whose import changes                                                                            | fixed    | task 5.2                                                         |
| P10 | grounding         | tasks.md:18                                 | nit        | Two edits in one task                                                                                                       | rejected | both are one property of `EditSteps`, `tasks.md` 3.1             |
| P11 | grounding         | specs/interface/native-forms/spec.md:7      | nit        | Open without the exception for a lost right                                                                                 | fixed    | the requirement names it                                         |
| P3a | reader            | design.md:99                                | major      | Reopens P3: a `pending` row holds the refused tag itself, so "the route has it" is always true                              | fixed    | the `seed` decides, taken out of `values`, decision 6, task 3.2  |
| P12 | grounding         | specs/guidebook/native-area-form/spec.md:56 | major      | "Opened again right after a refusal" promises refused values also where the open form showed the refusal, which is not kept | fixed    | only while the refused edit is kept, area and block              |
| P13 | grounding         | design.md:85                                | nit        | The server does not compare dates with `changed`                                                                            | fixed    | reason reworded, nothing depends on it                           |
| P14 | reader            | specs/logbook/native-ascent-form/spec.md:7  | apply-note | The specs tie Open to the present right, the design to the reason of the refusal                                            | fixed    | both specs name the reason                                       |
