# Tasks

Paths are under `apps/native/src/`.

## 1. The row

- [x] 1.1 Create `forms/fields/tapped/useRowKey.test.ts` and `forms/fields/tapped/useRowKey.ts`. Verify: green, and
      red with the key tied to the error.
- [x] 1.2 Modify `forms/fields/tapped/FieldRow.tsx`, `forms/fields/tapped/sheet/SheetField.tsx`, `forms/fields/page/PageField.tsx` and
      `blocks/form/location/section/LocationRow.tsx`: the `key` on the outermost view. Verify: 2.1.
- [x] 1.3 Modify `forms/story.harness.tsx`: the ascent type stands above the number. Verify: the fault shows there without 1.2.
- [x] 1.4 Modify `apps/native/.claude/rules/forms.md`: what a new kind of row needs. Texts: no new key.
- [x] 1.5 Modify `forms/fields/check/useCheck.ts`: a refusal of a value that was changed since the form opened counts from the first render on.
      Verify: its test in `useRowKey.test.ts`, seen red, and the number on the iPhone after a change in its sheet.

## 2. Check it

- [x] 2.1 iPhone, story `forms-formbody--refused`: number, grade, rating, type, date, toggle, location, ascent type and notes, refused out of
      view, at the default and the largest text. The height is the one of a refusal in view.
- [x] 2.2 iPhone: the sheet of a refused row stays open while its number leaves the refused value and comes back, and a refused switch
      goes on and off. A number whose error goes while it is out of view is 64 pt high again. A recording of a refusal in view, before
      and after: it appears at once in both, so there is no motion to reduce. The accessibility tree of a refused row: label, value and the error as its hint.
- [x] 2.3 Android: the bundle holds none of the changed rows, and the story on the phone looks as before.
- [x] 2.4 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
