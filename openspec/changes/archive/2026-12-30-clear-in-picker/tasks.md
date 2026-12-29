# Tasks

Native paths are under `apps/native/src/`. Each test is seen red first.

## 1. The sheet

- [x] 1.1 Texts: create `form_clear` and `form_none` in both languages. Verify: both files have them, sorted.
- [x] 1.2 Create `sheet.ts` with `sheet.test.ts`, `useSheet.ts`, `SheetField.tsx`, its Android twin and `SheetField.stories.tsx` in `forms/fields/tapped/sheet/`. Verify: an empty value is "None" in a conflict and "Add" without one; in the stories "Clear" is there only where the field is optional and has a value.
- [x] 1.3 Create `StepValue.tsx`, its Android twin, its stories and `useSteps.ts` in the same folder. Verify: the story at the highest value has plus switched off on both systems, and two fast presses count as two.

## 2. The fields

- [x] 2.1 Create `NumberPicker.tsx` and its Android twin in `forms/fields/number/`, and put `StepNumber` on the sheet without `version`. Verify: `numberText.test.ts` for `withUnit`; `PlainReplaced` still shows a replaced year; a number typed and then cleared with the keyboard open stays empty on both systems.
- [x] 2.2 Create `GradePicker.tsx` and its Android twin in `forms/fields/grade/`, put `GradeField` on the sheet with `start`, and delete `StepButtons`. Verify: `grade.test.ts` for `gradeSteps`, empty with and without a start, a start that is the second of its V grade, and at both ends.
- [x] 2.3 Move the rating to `forms/fields/tapped/rating/`, create `RatingPicker` and `RatingStars` with their twins, and put `RatingField` on the sheet. Verify: `rating.test.ts` and the stories.
- [x] 2.4 Move the date to `forms/fields/tapped/date/`: `DateField` chooses between `RequiredDate`, the old field without its cross, and the new `OptionalDate` with `Calendar`. Verify: `day.test.ts`; no `onClear` in `OpensField`; in a story that keeps its value, on both systems an optional date stays empty after another day was picked and cleared, and opening an empty one in a conflict changes nothing.

## 3. The forms

- [x] 3.1 Pass `conflicting` in `ascents/form/AscentFields.tsx`, `ascents/form/conditions/TemperatureField.tsx` and `route/form/RouteFields.tsx`, and the grade shown for the route in `ascents/form/AscentScreen.tsx`, with an `EmptiedConflicts` story. Verify: a press on the emptied side reads "None", and an empty grade starts at the route's.
- [x] 3.2 Rewrite the rules in `apps/native/AGENTS.md`: the list of fields, the right edge (a value or "Add", no cross and no minus and plus), and the width, which now changes with the value while the height stays. Verify: it names `SheetField`.

## 4. Check in the app

- [x] 4.1 Rebase onto `develop` once issue 1857 is merged. Its commit is the base until then.
- [x] 4.2 A look on iPhone and Android with the differences to the web, shown to the maintainer before the review.
- [x] 4.3 In the real forms: clear each field and save; a conflict with one empty side, chosen both ways and cleared; a number typed and swiped away; a refused number, which the iPhone scrolls to and Android names in its dialog.
- [x] 4.4 Both systems: phone, tablet and foldable, portrait and landscape with a screenshot of each, dark, German, smallest and largest text, accessibility tree and TalkBack. Android: phone only.
- [x] 4.5 A recording of each sheet and of a conflict's choice on both systems, with reduced motion too, checked against the list in `design.md`.
- [x] 4.6 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`, and `expo export` for both systems.
