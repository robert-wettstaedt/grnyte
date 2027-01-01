# Tasks

## 1. Packages

- [x] 1.1 Install `expo-video` and `expo-image-picker` in the Expo SDK's versions and `tus-js-client` in the web app's version in `apps/native`. `npm ls react react-native` shows one copy each.
- [x] 1.2 `app.config.ts`: the picker's config plugin with the camera and microphone sentences, the German ones under `locales.de.ios`, and no photo library access. A test in `app.config.test.ts`, seen red on a wrong value.
- [x] 1.3 `.fallowrc.jsonc`: the three packages in `ignoreDependencies`, with the issues that remove the lines.

## 2. Checks

- [x] 2.1 Prettier, eslint, the native tests, `npm run check -w @grnyte/native`, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 2.2 A debug build starts on the iPhone simulator, and its `Info.plist` holds the camera and microphone sentences and none for the photo library.
- [x] 2.3 A debug build and a Release build start on the Android phone, and the merged manifest holds the camera and microphone permissions.
