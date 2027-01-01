# Proposal

## Why

The native app's plan (`add-native-app`, media and uploads) names `expo-video`, `expo-image-picker` and `tus-js-client`.
None is installed. The first two hold native code, so each issue that uses one would need a new native build of the app.
Installed now, every issue that starts after this one builds on an app that already holds them.

## What Changes

- `apps/native` depends on `expo-video` and `expo-image-picker` in the versions of its Expo SDK, and on `tus-js-client`
  in the version the web app uses.
- `app.config.ts` lists the picker's config plugin: the sentences for the camera and the microphone in English and
  German, and no access to the photo library.
- `.fallowrc.jsonc` names the three packages as used, until their first import.

## Non-goals

- Video playback (#1295), picking media and uploading it (#1296, #1297): no module imports the packages yet.
- Anything visible: no screen, no prompt and no text in the app changes.
- `expo-video`'s config plugin: it does nothing without background playback or picture in picture, which the plan does not use.
- Routes, mutators, tables and the server: none are touched, and nothing is client-breaking. No web tab notices the deploy.

## Capabilities

### New Capabilities

- none (dependencies and build configuration only).

## Impact

A native build made before this change lacks the two native modules. Its runtime version differs from the next build's,
as after every change to `package.json`. No update is published yet, so no build is left behind.
