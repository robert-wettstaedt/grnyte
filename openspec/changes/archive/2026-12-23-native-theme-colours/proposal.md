# Theme and colours for the native app

## Why

The native app has no theme. Each screen picks black or white by hand, the Android bar reads a written-out
palette, and nothing tells the navigator or the window which appearance is on. In dark mode a light window
shows behind the status bar and the tabs stay light.

This is the slice of `add-native-app` for #1265. Decision 10 of that change sets the frame: one violet seed,
the tint on iOS, a generated Material palette on Android, grade and ascent-status colours from the shared
library, and the system decides the appearance.

## What changes

- A theme module in `apps/native/src/theme/`: one hook that answers the app's colour roles as hex values for
  the appearance that is on, and the navigator's theme built from the same roles.
- The root layout gives the navigator that theme and paints the window in the theme's background.
- The Android bar, the start screens and the stories read the roles. `shell/barColors.ts` goes.
- The shared colour module gains the brand's violet with its text colour for both appearances, and the text
  colour of each grade band. The web's token test pins them to `grnyte.css`, which stays unchanged.

## Out of scope

- A theme switch: the system appearance decides (decision 10).
- Type, spacing and radius tokens: no screen needs them yet.
- The map's own colours (`map/style.ts`), which follow the web's map style, and marker colours (#1287).
- The sign-in screens' stand-in palette, which is replaced once those screens are on `develop`.
