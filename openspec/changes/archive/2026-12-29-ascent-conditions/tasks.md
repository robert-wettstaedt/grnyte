# Tasks

Native paths are under `apps/native/src/`. Each test is seen red first.

## 1. Values

- [x] 1.1 Modify `ascents/form/device/editedAscent.ts` with its test: `AscentEdit` has `humidity` and `temperature`, read from the row, `null` for nothing. The empty values in `AscentSteps.tsx` and
      `AscentEditSteps.tsx` get both. Verify: `editedAscent.test.ts` reads 14 and 60, and nothing as `null`.
- [x] 1.2 Modify `ascents/form/device/logAscent.ts` with its test. Verify: `logAscent.test.ts` finds both on the row and in the queued args, 0 as 0, and neither where they are empty.
- [x] 1.3 Modify `ascents/form/device/saveAscent.ts` with its test. Verify: `saveAscent.test.ts` changes both, takes both away, and queues no temperature when only the notes of an
      ascent with 55 °C change, which the schema would refuse.
- [x] 1.4 Modify `ascents/form/device/refusedAscent.ts` with its test. Verify: `refusedAscent.test.ts` reads both back, 0 as 0 and nothing as `null`, for a new ascent and for an edit.

## 2. Fields

- [x] 2.1 Create `ascents/form/conditions/temperature.ts` with `temperature.test.ts`: both conversions in both units, and no minus zero. Verify: its test.
- [x] 2.2 Create `ascents/form/conditions/TemperatureField.tsx` with `TemperatureField.stories.tsx`: empty, filled, Fahrenheit, outside the range. Verify: `stories.test.ts`, and the stories on both systems.
- [x] 2.3 Modify `ascents/form/AscentFields.tsx`, `AscentFields.stories.tsx` and `AscentScreen.tsx`: the card with both fields, `imperial`, and the choice at each. A story with a conflict at the
      temperature alone; the filled one and the one with all conflicts have both. Verify: the stories on both systems.
  - Apply note: both fields keep a constant key and take a changed value by `version`. `StepNumber` gets it in `forms/fields/number/`, with a `Replaced` story.
- [x] 2.4 Texts: every key exists in both languages. Verify: no new key in `packages/shared/messages/`.
- [x] 2.5 Modify `apps/native/AGENTS.md`: where the conditions' fields are. Verify: it names `form/conditions/`.

## 3. Check in the app

- [x] 3.1 Rebase onto `develop` once #1803 is merged, code and spec. Verify: both providers open a refused ascent, and its delta and this one agree on the requirements they share.
  - Apply note: `device/opened.ts` lists the form's fields, and without the two a refusal at one of them showed above the fields instead of at it. `opened.test.ts` covers both.
- [x] 3.2 A first look on iPhone and Android with the list of differences to the web app, shown to the maintainer before the review. It does not wait for 3.1.
- [x] 3.3 On a throwaway stack: an ascent logged and one edited offline show both values at once and reach the server; a conflict at each with its choice; values cleared; a
      stored 45 °C kept; Fahrenheit; a refused ascent opened again.
- [x] 3.4 Both systems: phone, tablet and foldable, portrait and landscape with a screenshot of each, dark, German, smallest and largest text, accessibility tree and TalkBack. Android: phone only.
  - Apply note: the longest label ran into the number: on Android at larger text a word broke, on the smallest iPhone and the closed foldable "100" covered its unit or became an
    ellipsis. The number now stands below its label where the room is too small for both (`StepNumber`, story `Longest`).
  - Apply note: when a turn changes that, the system's stepper started again at its minimum, and what was typed stayed although the form held another number. The row is built anew then, and
    shows the form's number. VoiceOver: tree checked, speech not heard. Android keeps the row and corrects the number when the turn ends the typing.
- [x] 3.5 A recording of minus and plus and of a conflict's choice on both systems, with reduced motion too.
  - Apply note: press a side with the form scrolled to its end. On Android nothing may move but the number.
- [x] 3.6 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`, and `expo export` for both systems.

## Discovered

- [later] #1867 The grade field's stepper on iPhone shares the row that changes its shape at large text, so it should start again at its minimum too. Read, not driven.
- [later] #1874 Some Android keyboards reportedly show no minus on the number keyboard, so a temperature below zero can only be reached with the minus button there.
