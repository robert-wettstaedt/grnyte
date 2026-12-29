# Plan review

Status: clean (2026-12-29)

## Snapshots

- Round 1: `7f02b3e489f7128f41fdb5c7ee4c0ebb409725e3`
- Round 2: `fb13efcf69bf16b90c621702d78300167ce2ca59`
- Round 3: `aca23a12f08e6115a3a8e491a57c50793c696b64`, clean apart from one clause (#P17), which its reviewer needed no further round for

## Paraphrases

### Round 1

**What this proposes.** The rows of a grade, a rating, a number with minus and plus, and an optional date become quiet. Each shows its value or "Add", and a tap opens a system sheet with the field's control. Changes in the sheet count at once. An optional field with a value gets a "Clear" there, which empties it and closes the sheet. Grades and numbers stand between minus and plus, which switch off at the ends of the range on both systems. In a conflict an empty version reads "None", and the choice between versions stays below the row. The old ways to clear go: the "No grade" option, the second tap on a star and the date's cross.

**How the existing system works, per this plan.** Form fields are controlled: they call the form's `onChange`, and no read or write path is involved. Today each optional field is emptied in its own, mostly hidden way, and a stepped number only through the keyboard. A `ConflictField` can stand below a field and switch between the own and the other version. An edit made on the other version becomes the own one (`typed`), and the shown side follows from the value (`sideOf`). `version` makes a number field rewrite its text when a side is pressed. The only date in use is required, and the optional kind is kept on purpose.

### Round 2

**What this proposes.** The row of a grade, a rating, a number with minus and plus, and an optional date becomes quiet: it shows only the value or "Add", plus its last line. A tap opens one shared sheet (`SheetField`) with the field's control, and every change there counts at once. An optional field with a value gets "Clear" in the sheet, which empties it and closes the sheet. Grades and numbers stand between minus and plus. The first press on an empty grade gives the route's grade in the ascent form, and otherwise the middle one. In a conflict an empty version reads "None", and the choice between versions stays below the row.

**How the existing system works, per this plan.** The controls sit in the row, and each kind is emptied its own way: "No grade" in the menu, a second tap on the current star, a cross on the date, or the keyboard for a number. Fields only call the form's `onChange`, so no read or write path is involved. `ConflictField` below a field switches between two versions. An edit on the other version becomes the own one (`typed`), and the shown side follows from the value (`sideOf`). `version` makes a number field rewrite its text after a side is pressed or the unit arrives late. A refused field that is typed in takes the focus. Any other is scrolled to and read out on iPhone, and named in a dialog on Android.

### Round 3

**What this proposes.** The rows of a grade, a rating, a number with minus and plus, and an optional date show only the value or "Add", plus their last line. A tap opens one shared sheet (`SheetField`) with the field's control, where every change counts at once. An optional field with a value gets "Clear" there, which empties it and closes the sheet. Grades and numbers stand between minus and plus. The first press on an empty grade gives the grade the ascent form shows for its route, otherwise the middle one. In a conflict an empty version reads "None", and the choice between versions stays below the row.

**How the existing system works, per this plan.** The controls sit in the row, and each kind is emptied its own way: "No grade" in the menu, a tap on the current star, the date's cross, or the keyboard. Fields only call the form's `onChange`, so no read or write path changes. `ConflictField` switches between two versions: an edit on the other one becomes the own one (`typed`), and the shown side follows from the value (`sideOf`). A refused field that takes no focus is scrolled to and read out on iPhone, and named in a dialog on Android.

## Claims

Round 1 checked 25 claims. Two were contradicted (#P5, #P6), one was incomplete (#P9), and the rest hold, the conflict logic (`typed`, `sideOf`) included. Round 2 checked eight changed claims, and two were contradicted (#P14, #P12).

## Findings

| #    | raised by         | file:line            | severity   | claim                                                                                                         | status | reason or evidence                                                                                                                               |
| ---- | ----------------- | -------------------- | ---------- | ------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| #P1  | reader            | design.md, Conflicts | major      | "Clear" undoes itself on a number with the focus: leaving it writes the typed text                            | fixed  | `useSheet` takes nothing from the control after "Clear"; spec scenario; 2.1                                                                      |
| #P2  | reader            | spec.md, design.md   | major      | Spec and design disagree on an empty date, and opening one in a conflict replaces the own day                 | fixed  | Both systems start on today, never in a conflict; spec scenario; 2.4                                                                             |
| #P3  | reader            | tasks.md 3.3         | major      | Where a field's last line goes is open                                                                        | fixed  | design.md, One sheet for every kind; spec                                                                                                        |
| #P4  | reader            | design.md            | major      | `forms/fields/` gets three more folders and is over the limit already                                         | fixed  | The three folders stand below `tapped/`, so it gets none                                                                                         |
| #P5  | grounding         | design.md:41         | blocker    | Android's inline calendar cannot be empty either, and both report a day after "Clear"                         | fixed  | design.md corrected; as #P1; 2.4                                                                                                                 |
| #P6  | grounding         | design.md:74         | blocker    | The web's rating has no "Clear", and its empty grade hides minus and plus                                     | fixed  | Differences to the web                                                                                                                           |
| #P7  | grounding, reader | spec.md              | major      | A stepped number is no longer typed in its row, so a refused one cannot take the focus                        | fixed  | MODIFIED requirement; design.md, A refused field; 4.3                                                                                            |
| #P8  | grounding, reader | tasks.md             | major      | `StepButtons` goes before its users do, and the texts come last                                               | fixed  | Texts are 1.1, the deletion is in 2.2, `SheetField` has its own story                                                                            |
| #P9  | grounding, reader | design.md:50         | apply-note | `version` also carries the unit, which can arrive late                                                        | fixed  | design.md, Conflicts: the unit starts the control anew                                                                                           |
| #P10 | grounding         | tasks.md:22          | apply-note | The rule on a field's width becomes false                                                                     | fixed  | 3.2                                                                                                                                              |
| #P11 | grounding, reader | tasks.md:8           | apply-note | `src/stories.test.ts` asks for a story of `SheetField`                                                        | fixed  | 1.2                                                                                                                                              |
| #P12 | reader            | design.md, Conflicts | apply-note | iOS keeps a closed sheet's content, so the text is not made anew by itself                                    | fixed  | Reopened in round 2: the sheet used here drops its content when closed. Starting anew stays, for an opening before the last closing has finished |
| #P13 | reader            | design.md            | apply-note | The app's `Sheet` could serve on Android                                                                      | fixed  | The reason is in design.md                                                                                                                       |
| #P14 | grounding         | design.md:43         | blocker    | The grade the ascent form has is the average of the climbers, not "the route's own"                           | fixed  | "the grade the form shows for the route" everywhere                                                                                              |
| #P15 | grounding         | spec.md:112          | apply-note | A form opened with a refused write has no dialog                                                              | fixed  | "a save refuses"                                                                                                                                 |
| #P16 | reader            | tasks.md:14          | apply-note | A start that is the second of its V grade is not among the rungs                                              | fixed  | design.md, One sheet for every kind; 2.2                                                                                                         |
| #P17 | reader            | design.md:43         | blocker    | The shown grade is the average of the route's own grade and its climbers' opinions, not of the opinions alone | fixed  | The clause; no behaviour, task or check changes                                                                                                  |
