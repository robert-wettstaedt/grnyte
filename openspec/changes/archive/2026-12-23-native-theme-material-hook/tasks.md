# Tasks

## 1. Android palette from Expo's hook

- [x] 1.1 Add `@expo/ui` at the version `expo/bundledNativeModules.json` names. Verify `npm ls react
react-native` shows one copy of each.
- [x] 1.2 Read the Android roles from `useMaterialColors({ seedColor: BRAND_COLORS.light.tint })` through
      `fromMaterial`, and delete the written-out palette. Verify on the Android phone that the bar and a
      screen look as before in light and dark, and that a runtime switch repaints them.

## 2. Sign-in screens

- [x] 2.1 Replace `auth/ui/colors.ts` with `useTheme()` in the sign-in screens and delete the file. Verify the
      screens in light and dark on the iOS simulator and the Android phone.

## 3. Loading placeholders

- [x] 3.1 Replace `loading/colors.ts` with `useTheme()` in the loading placeholders and delete the file. Verify
      the placeholder stories in light and dark on the iOS simulator.

## Discovered

- [later] #1265 The placeholder stories on the Android phone in light and dark: the phone was in use.
- [later] #1265 An Android Release build with `@expo/ui`, which only R8 can fault: one build is planned once the
  native parts are together, and it has to pass before a release.
