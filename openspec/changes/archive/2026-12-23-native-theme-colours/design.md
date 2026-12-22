# Design

The frame is decision 10 of `add-native-app`. This file holds what that decision left open.

## 1. One hook, ten roles, hex values

`useTheme()` answers `background`, `surface`, `text`, `muted`, `border`, `tint`, `onTint`, `error`, `selected`
and `onSelected`. Every value is `#rrggbb` or `#rrggbbaa`, because React Native parses no `oklch()` and a
`PlatformColor` reference kept its light value after a runtime switch on Android.

The roles are the ones a screen on `develop` or the sign-in screens use. A new role is added with its first
user, not before.

- Android (`useTheme.android.ts`): `useMaterialColors({ seedColor })` from `@expo/ui`, mapped as `surface`,
  `surfaceContainer`, `onSurface`, `onSurfaceVariant`, `outline`, `primary`, `onPrimary`, `error`,
  `secondaryContainer`, `onSecondaryContainer`. Until `@expo/ui` 58.2 can be installed the file holds the same
  palette written out, computed once with Material's tonal-spot scheme for the seed.
- iOS (`useTheme.ts`): Apple's system colours for the appearance, written out, with the brand's violet as
  `tint`. Native controls and bars keep the real system colours; only content drawn in JavaScript reads the
  table. The table does not follow "Increase Contrast".

## 2. The violet in dark

The web lifts its violet on a dark surface and puts dark text on it. iOS gets the same pair: `BRAND_COLORS`
in the shared module holds `tint` and `onTint` for light and dark, pinned to `--color-primary-500` and
`--color-primary-contrast-500` of `grnyte.css`. The light `tint` is the seed. Android derives its own pair
from the seed, as Material does.

## 3. The navigator and the window

The root layout wraps everything in the router's `ThemeProvider` with a theme built from the roles
(`primary` is `tint`, `card` is `surface`, `notification` is `error`). That colours screen backgrounds,
headers and the native tabs. The same layout sets the window's background through `expo-system-ui`, so no
light window shows during a transition or behind a transparent bar.

## 4. Grade text colours

`GRADE_TEXT_COLORS` and `UNGRADED_TEXT_COLOR` sit beside the fills they belong to. They are the web's
`--grade-N-fg` and `--grade-ungraded-fg`.

## 5. Plain text

`ThemedText` is React Native's `Text` in the theme's `text` colour. Plain `Text` is black on iOS in both
appearances, so every screen that drew it was unreadable once the navigator turned dark.

## The PWA's look against the app's

Fixed here:

- In dark the window stayed light behind the status bar, and screens and tabs stayed light.
- The selected iOS tab and links were system blue; they take the violet.
- The Android bar's palette was generated from `#7b45a8`. The PWA's violet is `#9549ba`
  (`--color-primary-500`), which is the seed now.
- The PWA lifts the violet in dark and puts dark text on it. iOS does the same.
- Grade fills and text colours, the ungraded neutral of both appearances and the ascent-status colours are
  one module for both apps, pinned to the PWA's CSS by a test.

Different on purpose (decision 10 of `add-native-app`):

- No theme switch: the system appearance decides.
- System fonts and platform corner radii; no Space Grotesk headings.
- Surfaces and text. The PWA has warm granite neutrals. iOS draws the system's white and black, Android the
  Material palette generated from the violet, whose neutrals carry a little of it.
- On Android the accent is Material's primary for the seed (`#755085` light, `#e3b7f4` dark), calmer than
  the PWA's violet.
- Errors use each platform's red, not the PWA's error ramp.
- The map keeps the colours of the web's map style.

Open:

- The Android palette is written out until `useMaterialColors` can replace it (change `native-theme-material-hook`).
- The iOS table does not follow "Increase Contrast".
- React Native's `Button` in the temporary screens keeps the system blue on iOS. The screens that replace
  them use themed controls.
- No success, warning or link role yet: no screen needs one.
- The sign-in screens keep their stand-in palette until they are on `develop` (the same change).

## Test-first seams

- The web's `tokens.test.ts`: the new shared values against `grnyte.css`. Seen red by changing one value.
- `apps/native/src/theme/roles.test.ts`: every role of both iOS tables is a hex value, `text` on `background`
  and `onTint` on `tint` reach 4.5:1, the Material mapping, and the navigator's theme.
- A runtime switch to dark is seen on the simulator and the phone. No Node test can show it.

## Removed first

- `shell/barColors.ts` and the `colors` props that pass it down.
- The hand-picked ink and paper pairs in the root layout and the temporary sign-in screen.
- The dark variants of the tab item's stories: a story follows the device's appearance.
