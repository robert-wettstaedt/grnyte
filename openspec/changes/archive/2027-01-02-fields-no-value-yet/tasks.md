# Tasks

## 1. Fields without a value yet (`apps/native`)

- [x] 1.1 `Held` beside `FieldProps`, with a type test, and `useCheck`, with tests that a waiting field keeps its hint and has no error
- [x] 1.2 Text and number fields on both systems. Red first: a test of `useField` that the arriving text is written and nothing is reported to the form, and one of the number field's text
- [x] 1.3 Page, tags and first ascensionist rows on both systems, each with a story of the state
- [x] 1.4 Sheet rows (grade, rating, number with steps, temperature, optional date) on both systems, with a test that a press opens no sheet, and stories
- [x] 1.5 The required date on both systems, with a story
- [x] 1.6 Ascent type and location on both systems, with stories
- [x] 1.7 The field lists of the forms (`EditFields`, `RouteFields`, `AscentFields`) take a form without values, each with a story of the state and one in which the values arrive after three seconds

## 2. Checks

- [x] 2.1 Tests, typecheck, eslint, `lint:unused`, `lint:duplication` and `lint:health` after the rebase
- [x] 2.2 The single fields' waiting stories on iPhone and Android, light and dark
- [x] 2.3 A recording of the arriving values on iPhone and Android, with reduced motion too
- [x] 2.4 The accessibility trees of the waiting field lists on iPhone and Android
  - Apply note: the trees were checked, the speech of VoiceOver and TalkBack was not heard.
- [x] 2.5 Review until a round is clean
