# Design

Paths are under `apps/native/src/`. Reads and writes: none, a field only holds its form's value. Schema changes: none.

## Guidelines read

| Input         | iPhone                                                                                                                                                                                                                                                                             | Android                                                                                                                                                                                                                                                                                                             |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| All           | [Entering data](https://developer.apple.com/design/human-interface-guidelines/entering-data), [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)                                                                                   | Text fields: [overview](https://m3.material.io/components/text-fields/overview), [specs](https://m3.material.io/components/text-fields/specs), [guidelines](https://m3.material.io/components/text-fields/guidelines)                                                                                               |
| Number        | [Steppers](https://developer.apple.com/design/human-interface-guidelines/steppers), [Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields), [Virtual keyboards](https://developer.apple.com/design/human-interface-guidelines/virtual-keyboards) | Icon buttons: [specs](https://m3.material.io/components/icon-buttons/specs), [guidelines](https://m3.material.io/components/icon-buttons/guidelines). Scroll fields: [overview](https://m3.material.io/components/scroll-fields/overview), [guidelines](https://m3.material.io/components/scroll-fields/guidelines) |
| Choice, grade | [Pop-up buttons](https://developer.apple.com/design/human-interface-guidelines/pop-up-buttons), [Pickers](https://developer.apple.com/design/human-interface-guidelines/pickers)                                                                                                   | Menus: [overview](https://m3.material.io/components/menus/overview), [specs](https://m3.material.io/components/menus/specs), [guidelines](https://m3.material.io/components/menus/guidelines), [accessibility](https://m3.material.io/components/menus/accessibility)                                               |
| Date          | [Pickers](https://developer.apple.com/design/human-interface-guidelines/pickers)                                                                                                                                                                                                   | Date pickers: [overview](https://m3.material.io/components/date-pickers/overview), [guidelines](https://m3.material.io/components/date-pickers/guidelines), [accessibility](https://m3.material.io/components/date-pickers/accessibility)                                                                           |
| Rating        | [Rating indicators](https://developer.apple.com/design/human-interface-guidelines/rating-indicators)                                                                                                                                                                               | Lists: [specs](https://m3.material.io/components/lists/specs), [guidelines](https://m3.material.io/components/lists/guidelines)                                                                                                                                                                                     |
| On/off        | [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles)                                                                                                                                                                                                   | Checkbox: [specs](https://m3.material.io/components/checkbox/specs), [guidelines](https://m3.material.io/components/checkbox/guidelines). [Switch](https://m3.material.io/components/switch/guidelines)                                                                                                             |

## Where the design differs from them

1. **Android, last line inside the fill.** Material draws it below. Settled in #1499.
2. **Android, no error icon where the right edge holds a control** (number, choice, date, rating, on/off). Material asks
   for the icon. The red fill, the red label and the error text remain. Settled in #1499: one thing at the right edge.
3. **Android, number with two buttons.** Material's component for numbers is the scroll field. Expo UI lacks it, and it
   is far taller than a field. Settled in #1499.
4. **Android, rows for rating and on/off in a group of connected fields.** Material describes connected text fields and
   dropdowns only. Settled in #1499.
5. **Android, three star buttons in one row.** Material wants one selection control per list item, and two or three
   trailing actions at most. The three stars are one choice.
6. **Android, a wrapped last line in a connected field.** Material wants one line there. A long hint, a long translation
   or large text wraps, as in the merged `TextField`.
7. **Android, a long menu.** Material suggests a bottom sheet on small screens. #1499 names the menu.
8. **iPhone, stars.** Apple has no rating control for iOS. They are three system buttons with the system's star.
9. **iPhone, an empty choice or date.** Apple wants a useful default. A year or a grade has none, so the field says
   "Choose".
10. **iPhone, no clear button in the number field.** Apple shows one in text fields. There is no room beside the
    stepper, and the merged `TextField` has none either.
11. **Android, the label of a number with buttons stays beside the number.** Material's label moves to the top once the
    field is filled. The rows for rating and on/off have their label at the left too.
12. **Both, the grade's chip.** Neither system has a menu button in the color of its value. The maintainer wants the web
    app's chip, because the color explains the grade.
13. **Grade and optional date, a second control at the right edge.** The grade has the chip and minus and plus, the
    iPhone's date has its cross. Asked for by the maintainer. A number has its value and buttons there too.

## Built on the sign-in pages (#1488)

They brought `forms/fields/text/` (`TextField` and its parts), `forms/actions/` (the bar and its buttons) and
`forms/fields/ChoiceField`, a segmented control for two short options. The menu here is another control, so it is called
`MenuField`. A form takes `ChoiceField` for two or three short options that can stand side by side, and `MenuField` for
the rest.

## Android's top bar

A form is a page in `(modals)`, which the root stack presents as `modal`: a sheet on iPhone, a full page from below on
Android. Android's bar would show a back arrow by itself, and `FormBar` puts a cross there on a form's first page,
because it leaves the form (`interface/native-forms`). A pushed page keeps the arrow, which goes one page back.

Both stand on a round ground: `RoundButton`, `flat`, as the cross of a sheet over the map (`SheetBar.android`) and the
back arrow of the sign-in (`app/signed-out/_layout.tsx`) do. The system's own arrow takes no ground, so a pushed page
gets it through `headerLeft`. The sign-in's arrow becomes `button/BackButton`. `button/backBar` holds the stack options that show it on every page that can go back; they are empty on iPhone. The stacks of the feed and the profile, `SheetStack.android` (the filter's tags and climbers) and a form's steps take them. The photo viewer keeps its own cross on black.

The form's action (Save, Log, Next, Delete) is one filled button with its word, in place of the text button: the forms' own `FormButton`, `inline`, which has the spinner and the name for TalkBack already. It learns `destructive`, and keeps its width while it is busy. Material's
[app bars](https://m3.material.io/components/app-bars/guidelines) allow one filled or tonal button for the main action,
and the plain word looks weaker than the round cross beside it. Filled, not tonal, because minus and plus are tonal. A
destructive action is filled in the error color. It is never disabled
([dialogs](https://m3.material.io/components/dialogs/guidelines)). The cross has a ground too, but a neutral one.

## Folders

`text/` is full with seven modules, and the check in it is wanted by every field now, so the check leaves it. `fields/` itself holds six, so what lies loose in it moves into folders, and it ends with seven. Under `forms/fields/`:

- `check/`: `CheckContext` (from `fields/`), `fieldNote` with its test (from `text/`), `useCheck` (new: the part of
  `useField` that every field needs: the note, the claim for the focus, and the dialog when no focus arrives).
  `text/useField` keeps what is about typing and uses `useCheck`.
- `group/`: `FieldGroup` and `PlaceContext` (both from `fields/`).
- `choice/`: `ChoiceField` and `choice` (both from `fields/`), `MenuField`, `menuOptions` (the options of a menu).
- `number/`: `NumberField`, which draws `PlainNumber` or `StepNumber`; `numberText`; `useNumber` (what `StepNumber` does
  on both systems); `StepButtons` (the system's stepper on iOS, minus and plus on Android).
- `grade/`: `GradeField`, `GradeChip`.
- `tapped/`: `DateField`, `RatingField`, `ToggleField`, `FieldRow` (a label, its control and the last line below them),
  `OpensField.android` (a read-only text field that opens something).

## What exists already

- `map/explore/filter/rows/usePickerRow` draws a menu to choose from, on both systems. Its options move to `choice/menuOptions`, where the filter and `MenuField` both take them from: the tagged texts on iPhone, the items with
  a check mark on Android. The rest differs on purpose: the filter's row applies at once and has no "Optional", hint or
  error, and on Android it is a list row, not a text field.
- `map/explore/filter/rows/toggleRow` is one `Switch` on iPhone, which `ToggleField` uses as it is. On Android it relies
  on the padding and corners of Expo UI's `FieldGroup.Section`, which a form does not use, and has no place for the last
  line. `ToggleField` repeats its `toggleable` row in the form's look.
- `map/explore/match/useLater` gives a text once it has stood still for a while, which is what a held stepper needs. It
  takes any value then and moves to `loading/useLater`, because forms and map both use it.
- `forms/actions/FormButton` is the filled button of the sign-in pages, which the bar's action uses.
- `DateField`, `RatingField` and `NumberField` have no counterpart in the native app.
- `markdown/text/spans/GradeBadge` draws a grade as a React Native view. The topo viewer (#1298) turns it into a shared
  `GradePill`. The chip here is the label of a system menu, which SwiftUI and Compose draw themselves, so it shares the
  colors with them, not the view.

## Shared by every field

- **Props.** `hint`, `label`, `name`, `optional` as in `TextFieldProps`, plus `value` and `onChange` of the field's own
  type.
- **Optional.** Every field takes `optional`, on/off included.
- **Check.** `fieldNote` takes `empty: boolean` in place of its test for empty text, and a value of any type. A refusal
  still ends when the value differs from the refused one, compared with `===`: every value is a string, number, boolean
  or undefined.
- **A field without focus.** `useCheck` names the field in a dialog when the focus has not arrived after a second. A row
  that passes no `ref` gets just that, so nothing is added. On Android the read-only choice and date fields do take the
  focus.
- **iPhone, the last line.** `FieldRow` puts it below the row's content over the full width, so the control does not
  squeeze a long hint, and it stays last when large text moves the control below the label. This is unproven: SwiftUI
  may lay a control out differently once it stands in a `VStack`. Task 3.1 tries it before anything builds on it. If a
  control loses its row layout, the line goes into the control's label slot. "Optional" was tried there on the simulator
  and works; a long hint would then share the width with the control.
- **iPhone, low window.** A number's error stands beside its label, as in `TextField`, because it has the keyboard too.
- **Nothing kept twice.** Each field draws from its form's value. Only a number keeps something of its own: the text
  while it is typed. So whatever #1510 decides, a field that is drawn again shows the right value.

## Number

`NumberField` takes `value?: number`, `min`, `max`, `unit?`, `placeholder?` (the value that applies while it is empty, as the web's opacity and zoom levels show it), and either `step?` or `decimals?`: Expo UI's `Stepper`
counts in whole numbers only. The value is in the unit the person reads. The form converts it when it opens, rounded,
and when it saves (`temperatureField` in `packages/shared/src/i18n/units.ts`), never in between, so a value does not
shift while someone steps.

- **Without a step** there are no buttons: opacity and zoom levels. It is a `TextField` with a number keyboard on both
  systems. `TextField` learns `tidy`, which rewrites its text once it is left.
- **iPhone:** label left, then field, unit and the system's `Stepper`. The stepper repeats while it is held.
- **Android:** label, number, unit and buttons stand on one line, centred on each other. `FieldRow` holds them, with
  a bare `BasicTextField`: the floating label of Material's own field pushes the number down, below the middle of the
  buttons. The number is right-aligned, so the unit stands directly behind it. Two tonal icon buttons (40 dp, 48 dp to
  touch) follow. The field has no label of its own, so it gets its name for TalkBack.
- **Keyboard:** numbers only; with a minus where `min` is below zero (iPhone: numbers and punctuation, because its
  number pad has none; Android: the number keyboard, whose minus is checked on the phone, because Expo UI has no signed
  one); with a decimal sign where `decimals` is set. Comma and point both count as the decimal sign.
- **Rules**, pure and tested in `numberText.ts`:
  - The form always gets a number within the range, or nothing. While "5" is typed on the way to "50" with a minimum of
    10, the form holds 10. So saving with the keyboard open is safe.
  - Leaving the field writes the form's number back as text. Text that is no number, a lone minus included, empties it.
  - Minus and plus add the step and stop at the ends. From an empty field they count from the middle of the range,
    rounded to a step. The iPhone's stepper stands there while the field is empty.
- **No jump.** Expo UI's `Stepper` keeps a value of its own and takes over each new `value` prop. A late one sets it
  back under the finger, as the grade slider showed (#1512). `useLater` keeps the prop as it was while presses arrive and passes the new value on 150 ms after the last. Known limit: stepping back onto the held value within that
  time is not reported by Expo UI. On Android `StepButtons` counts
  each press from the last value it reported, so fast presses all count.

## Choice

`MenuField` takes `options: { label, value }[]` and `value?: string`.

- **iPhone:** `Picker` in the menu style. **Android:** `OpensField` in an `ExposedDropdownMenuBox`, the chosen option
  with a check mark, because Material wants more than color to show it.
- **Empty:** `form_choose`. It is an option of the menu only while the field is empty, or always when it is optional. An
  optional field names that option itself with `none`.

## Grade

`GradeField` looks like the web app's `GradePicker`: a chip in the color of the grade's band, which opens the menu, and
minus and plus, which go one rung easier or harder. Minus and plus are for a few steps, the menu is for the rest.

- **Chip.** The colors come from `getGradeColor` and `GRADE_TEXT_COLORS` in `packages/shared/src/theme/colors.ts`, as in
  the web app and in the Markdown text's `GradeBadge`. A small arrow in it shows that it opens. The color is never the
  only sign: the chip always holds the grade's name.
- **Empty.** The chip has a dashed outline and says `form_choose`. Expo UI draws no dashes on Android. Task 3.2 tries a
  React Native view as the menu's trigger there; if that does not open the menu, the outline is a plain line. Minus and plus are hidden until a grade is picked, as
  on the web.
- **The menu** lists `scaleRungs` as plain names, as the web's does, with "No grade" (`routes_form_gradeNone`) first if
  the field is optional. The stored grade goes in as the third argument, `current`, or a grade that is not the first of
  its V rung would match no option and look empty.
- **iPhone:** Expo UI's `Menu` with the chip as its label, a `Picker` in it, and the system's `Stepper` beside it. The stepper counts the rung's index and is fed through `useLater`. The menu opens at the top
  there too: SwiftUI scrolls to the choice only in a picker that draws its own button.
- **Android:** `DropdownMenu` with the chip as its trigger, and `StepButtons`, which `NumberField` uses too. The
  menu starts at the top there.
- **Screen readers:** the chip is one button, "Grade, 7a". On Android minus and plus are named
  `routes_form_gradeEasier` and `routes_form_gradeHarder`. The iPhone's stepper names them itself.

## Date

`DateField` takes and gives an ISO day (`2026-12-23`) or nothing, and takes `max` as one. No form needs an optional date
today; the maintainer wants every field to be able to be optional.

- **iPhone:** `DatePicker`, compact. It works with moments, so the day and `max` are passed as local noon and the choice
  is read with `localIsoDay`: no time zone or summer time moves it. The system's picker cannot be empty. An empty field
  shows a button with `form_choose` instead, which sets today, or `max` if that is earlier, and the picker takes its
  place.
- **Android:** `OpensField` with a calendar icon (new in `packages/shared/src/theme/icons.ts`) opens `DatePickerDialog`, which can start without a day. The day goes
  in as the ISO day and comes out of `toISOString()`, both UTC. `max` goes in as local noon: Expo UI reads that one in
  the phone's own time zone, and west of UTC a UTC day would lock today.
- **Clearing**, only while an optional date is filled, with a button named `common_clear`: on iPhone the system's round
  cross beside the picker, on Android a cross in place of the calendar icon, laid over the field, because a
  tap on a cross inside it would open the dialog too. A tap on the rest of the field still opens
  the dialog.

## Rating

`RatingField` takes `value?: 1 | 2 | 3`. Three system buttons, filled up to the rating. Tapping the current rating
clears it, as on the web. The last line says what the rating means ("Optional. Very good: Worth seeking out."), from
`routes_form_rating1` to `3` and their hints. Without a rating it says "Optional" alone; the web's hint for that case
only tells people that it is fine. A tap only, no drag, so nothing can jump.

- A menu with four entries would be fully native, but hides the stars behind a tap. #1499 settled on stars.
- iPhone: the buttons need the borderless style, or a tap anywhere in the row presses all of them.
- Screen readers: each star is a button named after its rating, and the current one is selected: a trait on iPhone, the
  `selectable` modifier on Android, whose `semantics` has no such word.

## On/off

- **iPhone:** `Toggle`. **Android:** a `FieldRow` with a `Checkbox`; the whole row is the target, and its touch feedback
  is clipped to the field's corners.
- It always has a value, so nothing is ever missing. With `optional` it says "Optional" like the others. A hint and a
  refusal show as in other fields.

## Screen readers

- The last line belongs to its field: as the hint on iPhone, inside the merged row on Android.
- The iPhone's stepper is the system's own and should be adjustable with a swipe; task 8.2 checks it.
- Android's minus and plus are two buttons with names, `ascents_form_conditionDown` and `Up` ("Lower Temperature"). Expo
  UI has no way to make a field adjustable, so this part of #1499's to-do is not met. The new value has to be heard
  after a press, so the value is part of the button's name; task 8.3 checks that.

## Tests

The app has no runner for components, so `fieldNote` and `numberText` are tested first, in Node, and seen red.
Everything else is a story and a check on the simulator and the phone.
