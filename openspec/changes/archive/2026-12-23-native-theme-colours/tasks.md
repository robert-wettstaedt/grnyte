# Tasks

## 1. Shared colours

- [x] 1.1 Extend the web's `tokens.test.ts` for the brand pair of both appearances and the grade text colours,
      and see it red.
- [x] 1.2 Add `BRAND_COLORS`, `GRADE_TEXT_COLORS` and `UNGRADED_TEXT_COLOR` to the shared colour module. Verify
      the test passes and `git diff develop -- apps/web/src/grnyte.css` is empty.

## 2. Theme module

- [x] 2.1 Write `roles.test.ts` (hex values, contrast, Material mapping, navigator theme) and see it red.
- [x] 2.2 Add `theme/roles.ts`, the iOS `useTheme.ts` and `ThemedText` with its story.
- [x] 2.3 Add the Android `useTheme.android.ts` with Material's palette for the seed written out.

## 3. Use it

- [x] 3.1 Delete `shell/barColors.ts`; the Android bar and the tab item read the theme. Drop the dark story
      variants.
- [x] 3.2 The root layout provides the navigator's theme and sets the window background. The start screens
      and the temporary screens read the theme, and the iOS tabs take its tint.

## 4. Verify

- [x] 4.1 Compare the PWA's colours with the app's and record each difference as fixed, on purpose or open.
- [x] 4.2 A runtime switch to dark repaints the app on the iOS simulator.
  - Apply note: German is not switchable until the language runtime (#1301); no copy changed here.
- [x] 4.3 The same on the Android phone.
- [x] 4.4 The sweep over the touched paths: prettier, eslint, tests, typecheck, `lint:duplication`,
      `lint:unused`.

Reading the Android palette from `useMaterialColors` and replacing the sign-in screens' stand-in palette wait
on outside events and are the change `native-theme-material-hook`.
