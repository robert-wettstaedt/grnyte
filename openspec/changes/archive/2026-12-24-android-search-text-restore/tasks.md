# Tasks

Paths are under `apps/native/src/`.

## 1. The field

- [x] 1.1 `map/explore/search/PillField.android.tsx`: hold the text in `useNativeState(start)` and pass it as `value`,
      with a `selection` state that starts at the text's end. Remove the `first` ref and the `setText` in the mount
      effect; its keyboard listener stays. Verify: typecheck, eslint.

## 2. On the phone

- [x] 2.1 With the unfixed app: type a search with results, change the app's language, return. The field is empty and
      the log shows the rejected `setText`. With the fix: the field shows the text, the cursor after it, and the list
      its results. Clear with the button and with the back arrow: field, list and map follow.
  - Apply note: the unfixed half runs on a development build made from the commit before 1.1, since only that logs the
    rejection.
  - Apply note: a tap sets its own cursor. Focus the field with TalkBack or a hardware Tab key, type a letter, and see it
    land after the text.
  - Apply note: seen on the phone, with the rejection in the log of the unfixed app. The cursor was not seen: a Tab key
    sent over adb does not focus the field, so its place rests on the library's source.
- [x] 2.2 The search for first ascensionists in the filter still starts empty, searches and clears.

## 3. Sweep

- [x] 3.1 Over the touched paths: prettier, eslint, the native vitest run, typecheck, `lint:unused`,
      `lint:duplication`, `lint:health`.
