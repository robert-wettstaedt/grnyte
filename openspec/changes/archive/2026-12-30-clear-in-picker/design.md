# Design

Native paths are under `apps/native/src/`.

## Context

Grade, rating and the numbers with a `step` are optional in every form that uses them. The date is required in the one form that has it, and its optional kind stays supported on purpose, for forms to come. `ConflictField` can stand below each. No reads or writes change: the fields call the form's `onChange` as before.

## Guidelines

| Page                                                                               | What it says here                                    |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------- |
| [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)     | A scoped task, dismissed by a swipe as well          |
| [Popovers](https://developer.apple.com/design/human-interface-guidelines/popovers) | Not in compact views: a sheet instead                |
| [Steppers](https://developer.apple.com/design/human-interface-guidelines/steppers) | One piece that sits next to the value it changes     |
| [Bottom sheets](https://m3.material.io/components/bottom-sheets/guidelines)        | A modal sheet in place of a simple dialog on a phone |

Effort medium. Deviation: none on Android, some on iPhone, both chosen by the maintainer or shown to them.

- The value stands between two round system buttons instead of beside Apple's stepper, as on the web. Holding a button no longer counts on, because Expo UI has no modifier for it.
- The sheet closes with an X, as the app's other sheets do, where Apple pairs "Cancel" with "Done". Every change counts at once, so there is nothing to cancel.

## Decisions

### One sheet for every kind

`forms/fields/tapped/sheet/SheetField` (with an Android twin) is the row, the check, "Add" or the value, and the sheet with the field's name, "Clear" and a close button. It takes the control as `picker`, and `useSheet` holds what both twins do. The row keeps its last line: "Optional" with the hint, or the error in its place. A rating's line still says what the chosen number means and keeps room for the longest one, so nothing below it moves. The sheet is Expo UI's `BottomSheet` or `ModalBottomSheet` and part of the row, because the app's own `Sheet` is a React Native view that cannot stand in a SwiftUI form. Android could take it, but its content would then be a second Compose island with its own height, and the twins would differ in more than their components.

| Field                | In the row                    | In the sheet                                                           |
| -------------------- | ----------------------------- | ---------------------------------------------------------------------- |
| Grade                | `GradeChip` without its arrow | `GradePicker`: the chip with its arrow and menu between minus and plus |
| Rating               | `RatingStars`                 | `RatingPicker`: three large stars and what the chosen number means     |
| Number with a `step` | The number with its unit      | `NumberPicker`: the number to type between minus and plus              |
| Optional date        | The day                       | `Calendar`: the system's calendar, open                                |

- `StepValue` is minus, the value and plus, close together in the middle of the sheet (the maintainer's question; Apple also keeps a stepper beside its value). Their common width is fixed and grows with the text size (`useStepRoom`), so no press moves a button. It replaces `StepButtons`.
- An empty number shows a dash before its unit. A tap anywhere between minus and plus types: the dash alone is smaller than a finger.
- On Android the number is as wide as its text and sets no `textAlign`: with one, Compose draws nothing once the text is wider than the least width, so "100 %" was invisible.
- `GradeField`, `RatingField`, `StepNumber` and `DateField` are one file for both systems.
- "Clear" is there only with `optional`. A required field uses the same row and sheet without it. Only a required date keeps its own field (`RequiredDate`).
- The rating's files move to `forms/fields/tapped/rating/` and the date's to `forms/fields/tapped/date/`, because `tapped/` would hold more than 7 modules. `forms/fields/` itself gets no new folder.

Every change counts at once and opening stores nothing, with one exception: the calendar of both systems cannot be empty, so opening an empty date gives it today, or the last day that can be picked. In a conflict it does not, because that would replace the person's own day before anything is picked. There the calendar only shows today, and today itself is picked by way of another day.

The first press gives an empty number the value beside the middle of its range, as before. An empty grade gets its `start`, and else the middle one. In the ascent form that is the grade the form shows for the route above its fields, the average of its own grade and its climbers' opinions, because most opinions are close to it. In the V scale, where one rung covers two Font grades, the start keeps its own rung as a chosen grade does.

After "Clear" the sheet takes nothing more from its control until it is opened again. A number that is left writes what was typed, and a calendar without a day falls back to one and reports it, both while the sheet is still closing. Each opening starts the control anew: one that comes before the last closing has finished would otherwise find the old text.

Not taken: menus for grade and rating (the maintainer: not natural, and minus and plus were gone), a popover (Expo UI forces it on a phone, where Apple advises against it), a menu of numbers (no typing).

### Conflicts

- The switch stays below the row and works without the sheet. The row shows the chosen side's value.
- `conflicting` makes an empty value read "None" instead of "Add": it is one of two versions then. It is muted, as in the text fields, where "Add" has the tint.
- "Clear" runs through `onChange`. On the other version it makes the empty value the own one, as every edit does (`typed` in `forms/conflict/choices.ts`). If the other version is empty as well, the switch moves there (`sideOf`).
- The number's text is made anew each time its sheet opens, so `StepNumber` no longer needs the `version` of #1857 for a pressed side. The unit that can arrive late, its other use, starts the control anew as well. A sheet covers the form, so nobody presses a side or saves behind an open one.

### What goes

`StepButtons`, the grade's "No grade" option, the rating's tap on the current star that cleared it, the cross of the date with `OpensField`'s `onClear`, and `version` where only `StepNumber` read it.

## State changes the reader sees

| Change                                     | How it moves                                                                  |
| ------------------------------------------ | ----------------------------------------------------------------------------- |
| The sheet opens and closes                 | The system's own motion, "Clear" and the close button included                |
| Another grade                              | Both chips blend their color and roll their name, as now                      |
| Another rating                             | The stars fill as now, in the sheet. The row's stars change at once behind it |
| "Add" to a value and back                  | At once, behind the sheet                                                     |
| The first value, or the last digit deleted | "Clear" appears or goes at once. The name does not move                       |
| Minus and plus on a number                 | The number changes at once, as text of a system field                         |
| Minus or plus reaches the end              | The button's own disabled look                                                |
| Another day                                | The calendar's own motion                                                     |
| A side of a conflict is pressed            | The value changes at once, as the date does                                   |

With reduced motion the systems replace their own motion, the chips change without a roll and the stars blend, as now.

## Differences to the web

- The web keeps the control in the row, with "Clear" beside a grade and a number. Opening and closing the sheet costs two taps more, and the row stays quiet instead.
- The web's rating has no "Clear": a tap on its current star empties it. In the app that tap goes, and the sheet has "Clear".
- The web hides minus and plus while the grade is empty. In the app they give it the first grade.
- The value stands between minus and plus on both.

## A refused field

A number with minus and plus has nothing in its row to type in anymore. It is one of the fields that take no focus, as a grade is: the iPhone scrolls to it and reads it out, and Android names it in its dialog.

## Layouts

`FormBody` limits the row's width. The sheet is as high as its content and stands above the keyboard. On a tablet the system limits its width. Where the calendar is higher than a phone in landscape, the sheet has to scroll.

## Tests

Plain functions in Node (`gradeMenu`, `gradeSteps`, `withUnit`, `emptyWord`, `startDay`). `src/stories.test.ts` asks for a story of `SheetField` and `StepValue`. Stories show each field empty, filled and in a conflict with one empty side. The rest is checked in the app.

## Risks / Trade-offs

- [A sheet over a form that is a modal itself] → checked in the real form with the keyboard open, not only in a story.
- [A number typed right before the sheet is swiped away] → every key already stores it, and leaving the field corrects it to the range. Checked on both systems.
- [The calendar's sheet in landscape] → checked on the smallest phone.
