# Tasks

Native paths are under `apps/native/src/`. Each test is seen red first.

## 1. The cross in a line of text

- [x] 1.1 Create the texts `form_clear` ("Clear", "Leeren") and `form_none` ("None", "Keine Angabe") in both languages. Verify: both files have them, sorted.
- [x] 1.2 Create `sayCleared` in `ui/a11y/`. Verify: its test sees the label and "None" announced.
- [x] 1.3 Add `clear` to `useField`. Verify: `useField.test.ts`: the native text and the form are empty after it, and it does nothing while another version is on its way.
- [x] 1.4 Draw the cross in `TextField.tsx` and its Android twin. Verify: stories for an optional field filled and refused; no cross in a required field or a password; the text keeps its width.

## 2. "Clear" in the bar of a page

- [x] 2.1 Add `onClear` to `Bar`, both `FormBar`s, `FormButton`'s spoken name and `StepBar`. Verify: in the app the button is there only while the page holds something.
- [x] 2.2 Give `TextPage` its `clearing` handle and use it in `TextStep`. Verify: after "Clear" the keyboard stays, new text starts empty, leaving keeps the old text, and the checkmark empties it.
- [x] 2.3 Clear the lists in `RouteTags` and `RouteFirstAscensionists`. Verify: in the app, during a search too.
- [x] 2.4 Move the title's rule out of `FormScreen` first, to `isTitleBelow` in `forms/actions/bar.ts`, and use it in `StepBar`, the steps with `FormBody` and `TextPage`. Verify: its test; German at 1.0, 1.3 and 2.0 on an Android phone shows every title whole and in one place with and without "Clear".

## 3. Conflicts

- [x] 3.1 Test an empty side in `forms/conflict/choices.test.ts`: cleared on the own version, on the other version, and with an empty other version, where the own text is kept. Verify: each fails when `typed` or `isTheirs` is changed to skip an empty value.
- [x] 3.2 Show "None" for an empty version in `usePageField` and as `TextField`'s placeholder. Verify: a test for the text and its room, with and without the fade; stories of a description and a name with an empty chosen version; in the app, "None" in a name whose conflict arrives while the form is open, and in a description with reduced motion on Android.

## 4. Rules

- [x] 4.1 Rewrite the rules in `apps/native/AGENTS.md`: the right edge (the cross while a field is typed in), the pages with "Clear", and where the title's rule stands. Verify: they name `onClear` and `isTitleBelow`.

## 5. Check in the app

- [x] 5.1 A first look on iPhone and Android with the differences to the web, shown to the maintainer, who agreed to it.
- [x] 5.2 In the real forms: clear and save each field, and read it again; a conflict with one empty side, chosen both ways and cleared.
- [x] 5.3 iOS on a phone, a tablet and a foldable, Android on a phone, portrait and landscape with a screenshot of each, dark, German, smallest and largest text, accessibility tree and TalkBack.
- [x] 5.4 A recording of the cross, of "Clear" on a text and on a list, and of a conflict's choice on both systems, with reduced motion too, checked against the list in `design.md`.
- [x] 5.5 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`, and `expo export` for both systems.
