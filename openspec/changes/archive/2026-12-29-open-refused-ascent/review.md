# Plan review

Status: clean (2026-12-29)

Round 1: `64a05c265d8f12cac6ae80155a430c557d643d99` (reader, grounding). One blocker, five majors.
Round 2: `48195518331a9b2cdba40ed56c12cdcf25b59dec` (reader, grounding). One major, #P9. All rows of round 1 confirmed.
Stopped by convergence: #P9 sits on the fix of #P5, and what fixes it is one file of the code; the requirement it cites stays as it was.

## Round 1, the reader's paraphrases

**What this proposes.** The native notice of a refused ascent gets an "Open" button, for a new ascent and for an edit, as long as the route or the ascent is still on the device. Open shows the existing ascent form with the refused values and says why they were refused: at the named field, as a choice between both versions, or in the line above the fields. Saving goes through the existing `saveAgain`, so there is one ascent, what waited behind it is sent, and the notice goes. Leaving without saving keeps the notice, and the form asks only if something changed since it opened. "Edit" on the ascent's row opens the same refused edit, the notice slides out when a form opens, and Share is hidden beside Open on an edit.

**How the existing system works, per this plan.** `RefusalNotices` reads the kept refusals from the device and draws a card for each, except while a form is open. Each refusal has an `href` to its form while its subject is on the device. The parts that turn a refusal into form values and settle it after a save exist, but no screen uses them. Both ascent forms are a provider around one page. `useFormRow` reads a form's row once and keeps what it found first. A root refusal shows the notice, and writes refused with it stand under it.

## Round 2, the reader's paraphrases

**What this proposes.** The native notice of a refused ascent gets "Open", for a new ascent and for an edit, while the route or the ascent is still on the device. Open shows the existing form with the refused values. It says why they were refused at the named field, as a choice between both versions, or in a line above the fields that stays while the form is open. It opens no dialog by itself. Saving goes through `saveAgain`, so there is one ascent, what waited behind it is sent, and the notice goes. Leaving keeps the notice, and the form asks first only after a change. "Edit" on the row opens the same kept edit, unless that edit was just discarded.

**How the existing system works, per this plan.** Refusals live in the device-only table `write_outcomes`. `RefusalNotices` draws a card for each root refusal, except while a form is open, and each refusal has an `href` while its subject is on the device. The parts that restore and settle a refused ascent exist, but no screen uses them. Both ascent forms are a provider around one page, and `useFormRow` reads the row once and keeps it. `FormScreen` shows a refusal at its field, or in a dialog when no field matches. On Android, a field that takes no focus also gets a dialog. Discarding hides a notice at once, but the refusal is only deleted when the Undo toast closes.

## Claims

34 claims about existing code checked: 32 hold, one is contradicted (#P1), one lies outside the repository (the order of buttons in the platforms' guidelines). Round 2 checked 16 more: all hold.

## Findings

| #    | raised by         | file:line                  | severity   | claim                                                                                               | status | reason/evidence                                                                             |
| ---- | ----------------- | -------------------------- | ---------- | --------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------- |
| #P1  | grounding         | design.md:100              | blocker    | On Android the card does not slide when the line goes                                               | fixed  | The line stays while the form is open                                                       |
| #P2  | reader, grounding | native-ascent-form spec:40 | major      | `interface/native-forms` asks for the dialog; "filled with what the device holds" is no longer true | fixed  | Both requirements modified                                                                  |
| #P3  | reader            | design.md:48               | major      | "Edit" opens an edit that was just discarded                                                        | fixed  | `discarded.ts`, a scenario, tasks 2.1, 2.3 and 4.2                                          |
| #P4  | reader            | spec:7                     | major      | Open can lead to a page without a form when the person lost the right to edit                       | fixed  | The spec speaks of a route or ascent that is gone; the case is a stated risk, as on the web |
| #P5  | reader            | design.md:71               | major      | On Android a reason at a field opens a dialog by itself, and the phone vibrates                     | fixed  | `known` refusals, task 2.6                                                                  |
| #P6  | reader, grounding | design.md:51               | apply-note | The same refusal object on every render; the comment in `useFormRow`                                | fixed  | In the design; the file is in `x-paths`                                                     |
| #P7  | grounding         | design.md:38               | apply-note | Open over a place's sheet on the iPhone                                                             | fixed  | Task 4.2                                                                                    |
| #P8  | grounding         | design.md                  | nit        | Streams and mutators not named                                                                      | fixed  | In the context                                                                              |
| #P9  | reader            | tasks.md:18                | major      | A refused field is silent for VoiceOver, against the requirement                                    | fixed  | Only Android's dialog is left out; it reads the field out instead, task 2.6                 |
| #P10 | reader, grounding | design.md:86               | apply-note | Which line shows when a reopened edit meets a conflict                                              | fixed  | The conflict's                                                                              |
| #P11 | reader            | design.md:92               | apply-note | An empty required field would be silent too                                                         | fixed  | Known only until the form is asked                                                          |
| #P12 | grounding         | design.md:65               | apply-note | Hidden ids outlive the notices                                                                      | fixed  | Emptied on unmount                                                                          |
| #P13 | grounding         | review.md #P6              | apply-note | The comment in `useFormRow` has no task                                                             | fixed  | Task 2.4                                                                                    |
