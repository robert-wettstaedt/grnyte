# Tasks

## 1. Window size

- [x] 1.1 Write `windowSize.test.ts` at 599, 600, 839 and 840 wide and 479 and 480 high, and see it red.
- [x] 1.2 Add `windowSize.ts` and `useWindowSize.ts`; `barShape` and the Android bar read the classes.

## 2. App config

- [x] 2.1 Extend `app.config.test.ts` for the config values and the manifest's `configChanges`, and see it red.
- [x] 2.2 Set orientation, tablet support, both minimum versions and predictive back in `app.config.ts`, and add
      `density` and `fontScale` to the activity (#1421). Verify the generated manifest, `gradle.properties` and
      Xcode project.

## 3. Backups on iOS

- [x] 3.1 Add the local module `modules/backup` and call it when the database opens (#1405). Verify the attribute
      on the sync folder in a simulator.

## 4. Verify

- [x] 4.1 iPhone and iPad: rotation, a split window, both appearances, the tabs on the iPad.
- [x] 4.2 Android phone: rotation, density and text size change live and keep every tab's stack; back walks the
      stack; the APK refuses Android 12 (its `minSdkVersion`).
  - Apply note: no emulator runs here, so the refusal is read from the APK's manifest.
  - Apply note: a density change with the app in front left the map and some tab items at the old size; both are
    now keyed on the window's scale. A text size change with the app in front cuts the tab icons off until the
    app is next resumed, because `useWindowDimensions` reports the new text size only then.
  - Apply note: German is not switchable until the language runtime (#1301); no copy changes here.
- [x] 4.3 The sweep over the touched paths: prettier, eslint, tests, typecheck, `lint:duplication`, `lint:unused`,
      `lint:health`.
