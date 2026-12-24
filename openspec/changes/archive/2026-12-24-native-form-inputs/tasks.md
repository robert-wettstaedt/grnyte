# Tasks

Paths are under `apps/native/src/`. "Every state" is: filled, empty, optional, with a long hint, refused, and beside a
neighbour in a `FieldGroup`. A field's task is done when its story shows every state it can have, on its own system, in
light and dark, with nothing cut off at the largest text.

## 1. Start from the sign-in pages

- [x] 1.1 Rebase onto `develop` with #1488 and #1272, check every path and claim of this plan against what landed, and
      review the plan again (`/review-loop plan native-form-inputs`).

## 2. Remove first

Subtraction pass: the text check in `fieldNote`, the filter's own copy of the menu options and the form's own
`CloseButton` are in the way. The throwaway rows of section 3 go again with 8.1.

- [x] 2.1 Move, and update the imports: `forms/fields/CheckContext.ts` and `text/fieldNote.ts` with its test to `check/`,
      `FieldGroup` and `PlaceContext` to `group/`, `ChoiceField` and `choice` to `choice/`. The tests pass unchanged.
- [x] 2.2 Modify `check/fieldNote.ts`, test first and seen red: it takes `empty` and a value of any type. `empty` fails
      a required field, the values `false` and `0` do not, and a refusal ends once a number changes.
- [x] 2.3 Create `check/useCheck.ts` from `text/useField.ts`, which keeps the typing and uses it. The text fields'
      stories and the sample form behave as before: a refusal takes the focus, and a dialog names a field scrolled away.
- [x] 2.4 Create `forms/fields/choice/menuOptions.tsx` and `.android.tsx` from the options in
      `map/explore/filter/rows/usePickerRow`, and use them there. The filter's menus look and work as before.
- [x] 2.5 Move `map/explore/match/useLater.ts` to `loading/useLater.ts` and let it take a value of any type. The search waits as
      before.

## 3. Try the look

- [x] 3.1 iPhone simulator, throwaway rows in `temp/form/SampleForm.tsx`: a picker, a date with its cross, a toggle,
      stars, a number and a grade, each with a two-line hint below its row (`FieldRow` in the design), at the default
      and at the largest text. The line stays there if each row keeps its label left and its control right. Otherwise it
      goes into the label slot, and the design is corrected.
  - Apply note: also look whether the menu keeps the chip's color, opens at the chosen grade and reports a pick.
- [x] 3.2 Android phone, the same rows as throwaway: label, number, unit and two buttons on one line, centred on each
      other, empty and filled, also with a long label at the largest text; the touch feedback of a star and of the on/off row; the empty chip with dashes; a read-only field that opens the dialog, while its cross does not.
  - Apply note: type a minus on the phone's number keyboard here already. If the key is missing, a range below zero
    takes the text keyboard, and `numberText` refuses the rest.
- [x] 3.3 Show screenshots of both to the maintainer before the fields are finished. Task 5.1 does not depend on the
      look and goes on meanwhile.

## 4. Tapped fields

- [x] 4.1 `form_choose` in both message files: `Choose` and `Wählen`.
- [x] 4.2 Create `forms/fields/tapped/FieldRow.tsx`, with a story: `number/` uses it too.
- [x] 4.3 Create `choice/MenuField.tsx` and its stories.
- [x] 4.4 Create `tapped/OpensField.android.tsx`.
- [x] 4.5 Create `choice/MenuField.android.tsx`.
- [x] 4.6 Create `tapped/DateField.tsx` and its stories, empty, and optional with its cross.
- [x] 4.7 Add the calendar to `packages/shared/src/theme/icons.ts`, run the native app's `icons` script, and create
      `tapped/DateField.android.tsx`.
- [x] 4.8 Create `tapped/RatingField.tsx` and its stories.
  - Apply note: no `hint`: the last line says what the rating means.
- [x] 4.9 Create `tapped/RatingField.android.tsx`.
  - Apply note: `selectable` takes the press itself. On an icon button there would be two targets inside each other, so
    it goes on an icon with 48 dp to touch.
- [x] 4.10 Create `tapped/ToggleField.tsx` and its stories.
  - Apply note: Expo UI's `Switch` itself, not the filter's `toggleRow`, which takes no accessibility hint.
- [x] 4.11 Create `tapped/ToggleField.android.tsx`.

## 5. Number

- [x] 5.1 Create `forms/fields/number/numberText.ts`, test first and seen red: comma and point, a lone minus, text that
      is no number, a value outside the range while typing and on leaving, a step at both ends, a step from empty, a
      range below zero.
  - Apply note: one case at a time, each seen red before its rule is written. The expected numbers are written out, not
    computed.
- [x] 5.2 Create `number/NumberField.tsx` with its stories: `PlainNumber`, a text field, without a step, and
      `StepNumber` with one.
- [x] 5.3 Create `number/StepButtons.android.tsx` and `number/StepNumber.android.tsx`. The stories of both fields that use
      the buttons show them, also at both ends of a range.

## 6. Grade

- [x] 6.1 Create `forms/fields/grade/GradeChip.tsx`, `GradeField.tsx` and its stories: every color band, no grade, a V
      grade with `current`.
  - Apply note: one V grade can stand for several Font grades (a "rung" in the shared grade code), and the menu shows it
    once. Minus and plus go by rung.
- [x] 6.2 Create `grade/GradeChip.android.tsx` and `grade/GradeField.android.tsx`.

## 7. Android's top bar

- [x] 7.1 Create `button/BackButton.tsx` with its story from the arrow in `app/signed-out/_layout.tsx`, which then uses it
      with its label in the page's language, and `button/backBar.android.tsx` and `backBar.tsx` with the stack options.
- [x] 7.2 `forms/actions/FormBar.android.tsx`: `RoundButton` for its cross, `BackButton` on a page without `onCancel`.
      `CloseButton` with its story goes. Back on a form's second step returns to the first, and leaving the form from
      there still asks.
- [x] 7.3 `map/sheet/SheetStack.android.tsx` and the feed's and the profile's `_layout.tsx` take `backBar`. The filter's tags
      and climbers and a feed page show the arrow, with the room before the title that the sheet's cross has; the
      filter's first page keeps its cross, and a tab's first page has no button.
- [x] 7.4 `forms/actions/FormBar.android.tsx`: the action is `FormButton`, `inline`. `FormButton` learns `destructive` (filled in the error color) and keeps its width while busy, each with a story. `add-native-app`'s `design.md` and `specs/interface/native-forms/spec.md` say "a text action" there and are corrected with it.

## 8. Checks

- [x] 8.1 `temp/form/SampleForm.tsx` shows every field, required and optional, with a hint and with a refusal.
- [x] 8.2 iPhone simulator: hold plus and press it fast, and neither the number nor the grade goes back; type a value
      outside the range and save with the keyboard open; a refusal at each field; today can be picked and tomorrow not,
      near midnight and in a time zone west of UTC; landscape; VoiceOver, the stepper as adjustable included.
- [x] 8.3 Android phone: press plus fast; type a minus; each star and the whole on/off row take a touch, and its
      feedback fills the row; the menu with every grade; the grade's plus pressed fast; today can be picked and tomorrow
      not, near midnight and in a time zone west of UTC; TalkBack, the new number after a press included.
  - Apply note: midnight and the time zones ran as the fields' tests in zones from UTC-10 to UTC+14, not on a device with
    its clock moved. The iPhone's screen reader tree is checked, its speech is not heard.
- [x] 8.4 The verification matrix of `/grnyte-verify-native`.
- [x] 8.5 `apps/native/AGENTS.md`: which field a form uses for which value, the two exceptions to one thing at the right
      edge (the grade, an optional date), and `backBar` for a new stack. The exceptions also in `add-native-app/design.md`.
- [x] 8.6 The sweep over the touched paths: prettier, eslint, vitest, typecheck, `expo export` for both platforms,
      `lint:unused`, `lint:duplication`, `lint:health`.

## Discovered
