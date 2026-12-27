# Tasks

## 1. The line

- [x] 1.1 Create `apps/native/src/route/RouteLine.tsx` with a story per state: graded and rated, long name, no name, no grade, no rating. Verify: all of them in Storybook, also in large text, and the tree has one element with one label.
- [x] 1.2 Modify `apps/native/src/forms/actions/bar.ts`, `FormBody.tsx`, `FormBody.android.tsx` and `FormScreen.tsx`: `subtitle` also takes an element. A story shows it. Verify: the line starts where the fields' text or card starts, and a form with a text as its line looks as before.

## 2. The form

- [x] 2.1 Modify `apps/native/src/ascents/form/device/ascentRoute.ts`: read the rating too. Its test first, seen red.
- [x] 2.2 Modify `apps/native/src/ascents/form/AscentForm.tsx`: pass the line. Verify: a route with and without a grade, and the old text is gone.
- [x] 2.3 Modify `apps/native/AGENTS.md`: the line above the ascent form's fields no longer has to follow the badge rule.

## 3. Verification

- [x] 3.1 Prettier, eslint, native tests and typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 3.2 iOS: light and dark, English and German, the largest text, landscape, a tablet, and no jump when the form opens.
- [x] 3.3 Android: light and dark, German, the largest text, landscape, and no jump when the form opens.
- [x] 3.4 The screen reader says the line once. TalkBack on Android, the tree on iOS.
