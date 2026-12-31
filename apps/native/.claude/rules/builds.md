---
paths:
  - 'app.config.ts'
  - 'app.config.test.ts'
  - 'package.json'
  - 'metro.config.js'
  - 'babel.config.js'
  - 'modules/**'
  - 'plugins/**'
  - 'certs/**'
  - 'scripts/updates-key.mjs'
  - 'src/update/**'
---

# Builds, dependencies and updates

How to run a build in an agent session, and on which port it finds Metro, is in `/grnyte-verify-native`, "Build and
run".

## Building

- `npx expo prebuild`, then `npx expo run:ios --configuration Release` or `npx expo run:android`. `ios/` and
  `android/` are generated and ignored. Without the Expo CLI's install step: `./gradlew app:assembleRelease` in
  `android/`, or `xcodebuild -workspace <name>.xcworkspace -scheme <name> -configuration Release -sdk iphonesimulator`
  in `ios/`, then `adb install` or `xcrun simctl install`.
- `APP_VARIANT=production` builds `rocks.grnyte` ("grnyte"); unset, a build is the development app
  `rocks.grnyte.dev` ("grnyte dev"), which is never distributed. `app.config.ts` refuses production against
  anything but the prod origin, and the development app against it. `APP_VERSION_TAG` (`app-v1.2.3`) and
  `APP_BUILD_NUMBER` set the version numbers; prebuild again after changing any of the three, or `app.config.ts`.
- On a pull request, `app-android.yml` prebuilds and builds the Android debug app when `app.config.ts`, a file under
  `assets/` or `plugins/`, or a dependency changes. A local config plugin goes into `apps/native/plugins/`, or that
  build does not see it. iOS builds on no pull request.
- A native build inside an agent sandbox: Gradle needs the sandbox's proxy passed as `-Dhttps.proxyHost` and
  friends until its dependencies are cached, then `--offline` works. `xcodebuild` must run outside the sandbox,
  because the Swift package manager starts a sandbox of its own. `pod install` works there with
  `RCT_SKIP_CACHES=1` and `CP_HOME_DIR` and `CP_CACHE_DIR` pointed at a writable cache folder.
- A debug build loads its JavaScript from Metro when port 8081 reaches one, whoever started it, and only otherwise
  from its built-in bundle: map 8081 to your own Metro or remove the mapping.
- An Android Release build refuses plain HTTP, on purpose. Against a local stack use a debug build with the
  bundle built in (`debuggableVariants = []` in the generated `android/app/build.gradle`), and `adb reverse`
  each port.
- Only a Release build on Android is shrunk (R8), so only it shows a class or constructor that a library reaches by
  reflection and R8 removed: the app then crashes when it gets there, often at launch. After adding a native module
  or raising its version, build one, start it and use what the module does. A missing keep rule goes into
  `extraProguardRules` in `app.config.ts`.
- The device's reminder of unsent changes comes after a day; `EXPO_PUBLIC_REMINDER_SECONDS` at build time shortens it
  for a device check. Android gets a push token only in a build whose `GOOGLE_SERVICES_JSON` names Firebase's file.

## Dependencies

- One copy each of `react`, `react-dom`, `react-native`, `@powersync/common` and `@tanstack/db` across the
  workspaces: the root `overrides` and the exact versions here hold that. After changing a dependency, run
  `npm ls <name>`; if a second copy appears, restore the committed lockfile and install once.
  `@powersync/node` is pinned to the last release on the same `@powersync/common` as the React Native SDK.
- With more than one copy of `@storybook/react-native-theming`, a dev dependency for that reason, every story stops with
  "Cannot read property 'size' of undefined".
- Native module versions come from `node_modules/expo/bundledNativeModules.json`. `npx expo install` can fail
  where the npm config refuses releases younger than a few days; then install those versions by hand. For the
  same reason `expo` and `expo-router` may sit one patch behind what `expo-doctor` asks for.
- The default Metro config bundles the shared library, its `#` imports included. `metro.config.js`
  only wraps that default for Storybook; add to it only for a resolution the default cannot do.
- The root's `patches/` holds changes to packages, applied by this package's `postinstall`. Not the root's: Vercel
  installs from `apps/web`, which runs the root's scripts without its dev dependencies. A patched iOS library is
  listed in `expo.autolinking.ios.buildFromSource`, or Expo may link its prebuilt copy, which has no patch.

## Over-the-air updates

- `expo-updates` runs in Release builds only, starts itself in native code and is imported nowhere. It asks
  `/api/updates` on every start; nothing is published yet. `scripts/updates-key.mjs` makes the signing key, the
  certificate in `certs/` and the signed answer in `apps/web`. They belong together, and a test holds them to it.
  A new key needs a new `keyid` in `app.config.ts` and the script, and the endpoint keeps the old answer for the
  builds that ask for the old one in `expo-expect-signature`.
- The runtime version is a fingerprint of the native code, the app config and `package.json`'s `scripts`. Version
  and build number are not in it, nor are the edits `app.config.ts` makes to native files, and the certificate counts
  only by its path and `keyid`. An update whose JavaScript needs a changed edit must not go to older builds.
