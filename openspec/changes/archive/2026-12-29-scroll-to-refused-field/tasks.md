# Tasks

Native paths are under `apps/native/src/` unless they start with `modules/`.

## 1. The modifier, proven in the app

- [x] 1.1 Create `modules/scroll-to-row/` (`expo-module.config.json`, podspec, `ScrollToRowModule.swift`, `ScrollToRowModifier.swift`). Verify: an iOS
      dev build compiles, and the app starts and survives a reload.
- [x] 1.2 Create `forms/fields/check/scrollToRow.ts`, add `target` to `Body` in `forms/actions/bar.ts` and the modifier to `forms/FormBody.tsx`. Verify: typecheck, and every
      form looks as before.
- [x] 1.3 Set `id(name)` in `TextField.tsx`, `FieldRow.tsx` and `PageField.tsx`, and `id(field)` in `LocationRow.tsx`. Create `forms/story.harness.tsx`, a long form with one
      field of each kind and one button per field that sets the `target` directly, and a story for it in `forms/FormBody.stories.tsx`. Verify on an
      iPhone: from the far end each kind of row comes into view. - Apply note: `id(field)` needs the prop in `row.ts` and `pin` from `LocationField.tsx`, so do that part of 1.4 along with it.
- [x] 1.4 Modify `LocationRow.tsx`, its Android pair, `row.ts` and `LocationField.tsx`: the error in red, with and without a location, gone once the spot changes. Verify
      in a new state of `LocationField.stories.tsx`, light and dark, on both systems. - Apply note: give `useCheck` the text `spot` that `LocationField` has already, and `empty: at == null`. `fieldNote` compares with `===`, so the
      object would drop the error for a new spot with the same position.

## 2. The refused field asks for it

- [x] 2.1 Create `forms/useFormCheck.test.ts`, first and seen red. The seam is the form: the real `useFormCheck` around two fields with the real
      `useCheck`, one that takes the focus and one that does not. It catches which row is asked for, a second refusal of the same field, and
      what is said when. It cannot catch whether SwiftUI scrolls, which the story shows.
- [x] 2.2 Modify `CheckContext.ts`, `useCheck.ts` and `useFormCheck.ts`; `FormScreen.tsx` and `auth/ui/AuthPage.tsx` hand the target on, and the fixture in
      `AuthPage.stories.tsx` follows. The harness of 1.3 now uses the real
      `useFormCheck`, and its buttons refuse the field. Verify: 2.1 is green, and the story still scrolls to each kind.
- [x] 2.3 Create `fields/check/tellRefusal.ts` and `tellRefusal.android.ts`, and use them in `useCheck.ts`. Verify: 2.1, and no dialog for a field on iOS.
- [x] 2.4 Modify `apps/native/AGENTS.md`: rewrite the two places that say iOS cannot reach a far field and that a `Form` cannot be scrolled, and add that a
      new kind of row needs its `id`. Verify: no line there still sends a refused field to a dialog on iOS. Texts: no new key.

## 3. Check it

- [x] 3.1 A recording of the route form on iPhone, saved from the top with a year out of range, shown to the maintainer before the review.
- [x] 3.2 iPhone, in the story, portrait and landscape, on the smallest one too, five tries each: a field at the top, in the middle and at the
      end, and each kind without a keyboard. With the keyboard open and closed before the press. A row already in view does not move.
      Refused twice. With reduced motion. Largest text.
- [x] 3.3 Remove `missed` (`useCheck.ts`, `TextField.tsx`, `StepNumber.tsx`), which the repeated request replaces, and repeat 3.2 for a field that had the focus when
      it was scrolled away. `shut` stays.
- [x] 3.4 iPhone: the route form in the real app with a year out of range, and in Storybook the sign-in page refused and with an empty field sent
      by the keyboard's return key. Not driven: a name that the server refuses, in the route and the block form. It takes the same way as
      the refusals of the story.
- [x] 3.5 iPad and foldable. iOS 26 if a simulator is there for it.
- [x] 3.6 The announcement for a field without a keyboard, in the story: the text it is given. Not heard, as the simulator has no VoiceOver.
- [x] 3.7 Android phone: a text field out of view scrolls back, and a field without a keyboard gets its dialog, as before.
- [x] 3.8 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`, and `expo export` for both systems.
