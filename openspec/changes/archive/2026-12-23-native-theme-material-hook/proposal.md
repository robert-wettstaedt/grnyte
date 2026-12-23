# The theme's two waiting steps

## Why

`native-theme-colours` built the theme. Two of its steps wait on something outside it:

- The Android palette is Material's tonal-spot scheme for the violet, written out in
  `apps/native/src/theme/useTheme.android.ts`. Decision 10 of `add-native-app` reads it from
  `useMaterialColors({ seedColor })` in `@expo/ui`. The router asks for `@expo/ui` 58.2 as a peer, and the
  package registry's release-age rule holds that release back until 2026-12-23.
- The sign-in screens bring a stand-in palette, `apps/native/src/auth/ui/colors.ts`, marked for the theme.
  It can be replaced once those screens are on `develop`.

## What changes

- `@expo/ui` becomes a dependency of the native app, and the Android `useTheme` maps `useMaterialColors`
  through `fromMaterial`. The written-out palette goes. This needs one native build per platform.
- The sign-in screens read `useTheme()`, and their stand-in palette goes.
