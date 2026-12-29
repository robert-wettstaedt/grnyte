# Plan review

Status: clean (2026-12-29)

## Snapshots

- Round 1: `bd500ba7e35393740a2f3ec1f630f94ccdcfb708`
- Round 2: `15255969be70802ecb346fedfbba0dd8d05fc391`

## Paraphrases

### Round 1

**What this proposes.** Optional one-line fields in the native forms (a route's or block's name, a route's year) get a cross at their end while they are typed in and hold text. The pages for a description, notes, tags and first ascensionists get a "Clear" word in the top bar before the checkmark. It empties the page without asking, and the form takes the empty value only on the checkmark. In a conflict, an empty version of a description, name or year reads "None", and a screen reader hears "<label>, None" after a press. On Android the page title moves below the bar when text size or width leaves no room beside "Clear".

**How the existing system works, per this plan.** Long texts are edited on a page (`TextStep`), and tags and first ascensionists have their own steps. All use `StepBar` on top of `FormBar`. A page keeps its value to itself until the checkmark, and `useLeaveGuard` asks before a change is dropped. One-line fields are `TextField`, whose native text is written once and then only for another conflict `version`. `forms/conflict/choices.ts` works out from the value which side is shown. Tags and climbers have no choice: a save sends the difference to what the form opened with. `FormScreen` alone decides today when Android's title goes below the bar.

### Round 2

**What this proposes.** Optional one-line fields (a route's or block's name, a route's year) get a cross at their end while focused and filled. One press empties them and keeps the keyboard. The pages for description, notes, tags and first ascensionists get a "Clear" word in the top bar before the checkmark while they hold something; it empties the page without a question, and the form changes only on the checkmark. In a conflict, an empty version of a description, name or year reads "None" and counts as a version. Screen readers hear "<label>, None", and on Android in large text the page title moves below the bar.

**How the existing system works, per this plan.** `TextStep` serves the three long texts, while tags and first ascensionists have their own steps; all five use `StepBar`, which stands on `FormBar`. A page holds its value until the checkmark, and `useLeaveGuard` asks before a change is dropped. One-line fields are `TextField` (through `PlainNumber` for the year), driven by `useField`, which ignores keys while another version is on its way in (`isLate`). `choices.ts` already treats empty as a version, `usePageField` shows a page's value in its row, tags and climbers are saved as differences, and `FormScreen` holds the rule for a title below the bar.

## Claims

Round 1 checked every claim about code. Two were contradicted (#P1, #P2), one held only in part (#P3), and the rest hold, the conflict logic included.

## Findings

| #    | raised by | file:line                | severity   | claim                                                                                  | status     | reason or evidence                                                                                                    |
| ---- | --------- | ------------------------ | ---------- | -------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------- |
| #P1  | both      | design.md, Conflicts     | blocker    | Android drops `version` with reduced motion, so an empty version would not read "None" | fixed      | The hook is told not to fade; spec scenario; 3.2                                                                      |
| #P2  | both      | design.md, State changes | blocker    | First ascensionists that are taken off keep their row                                  | fixed      | The row says so now                                                                                                   |
| #P3  | both      | design.md, Conflicts     | major      | A placeholder slot added when a conflict arrives never shows on Android                | fixed      | The slot stays from the start; 3.2 checks an arriving conflict                                                        |
| #P4  | reader    | design.md, Guidelines    | major      | The answer about the place in the bar is not recorded                                  | fixed      | The maintainer agreed; design.md and 5.1                                                                              |
| #P5  | reader    | design.md, Conflicts     | apply-note | With two empty versions the own text is kept, which spec and 3.1 leave out             | fixed      | design.md, spec scenario, 3.1                                                                                         |
| #P6  | reader    | design.md                | apply-note | Three folders are at 7 modules                                                         | apply-note | No new module goes there: the fades stand in the existing ones                                                        |
| #P7  | reader    | design.md                | apply-note | `tellRefusal` and `common_clear` are not named                                         | fixed      | Both are named                                                                                                        |
| #P8  | reader    | tasks.md 5.3             | apply-note | "Both systems" against "Android: phone only"                                           | fixed      | 5.3 and design.md, Layouts                                                                                            |
| #P9  | grounding | design.md, Conflicts     | apply-note | The save sends the whole list and what it was, not the difference                      | fixed      | Reworded                                                                                                              |
| #P10 | both      | spec.md, Reduced motion  | major      | On iOS the fade stays with reduced motion, so "at once" is wrong there                 | fixed      | The scenario names Android. The loop converged: the only finding above an apply note was the wording of a round 1 fix |
| #P11 | both      | design.md, Conflicts     | apply-note | An area's required name would read "None" on iOS only                                  | fixed      | Only optional fields, on both systems                                                                                 |
| #P12 | reader    | design.md                | apply-note | `tellRefusal` opens a dialog on Android                                                | fixed      | Reworded: `sayCleared` always announces                                                                               |
