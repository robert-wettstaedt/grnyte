# Design

## What exists

- Native module versions come from `node_modules/expo/bundledNativeModules.json` (`.claude/rules/builds.md`).
- The web app already uses `tus-js-client`, so the lock file holds it and its dependencies.
- `app.config.ts` gives a permission's English sentence in the plugin's options and the German one under `locales.de.ios`.
- `lint:unused` has no baseline. A package that nothing imports is named in `ignoreDependencies` with its reason.

## Options checked

- **Versions:** `npx expo install` picks the SDK's versions but can fail under the npm config, so the versions from
  `bundledNativeModules.json` are installed by name.
- **`expo-video`'s config plugin:** without `supportsBackgroundPlayback` or `supportsPictureInPicture` it changes nothing.
  The plan plays video in the app's own viewer, so the plugin is left out.
- **`expo-image-picker`'s config plugin:** without it the library still adds the camera permission on Android, and iOS
  gets no sentences, so the first camera call would stop the app. With it and no options, iOS gets three vague default
  sentences, which the App Store review refuses.
- **Photo library access:** iOS's picker and Android's photo picker run outside the app and need no permission, so
  `photosPermission` is `false` and the app never asks. If #1296 finds that an original needs the permission, it sets the sentence.
- **Unused packages:** three lines in `ignoreDependencies`, each removed with the package's first import. A module that
  only imports the packages would be dead code itself.

## Decisions

- Camera and microphone sentences are set now, in both languages: #1296 takes photos and videos with the camera, and a
  recorded video has sound.
- `tus-js-client` needs no native configuration.
- Proof is a debug build that starts on the iPhone simulator and on the Android phone, and an Android Release build that
  starts, since only that one is shrunk.

## Look

Nothing visible changes.
