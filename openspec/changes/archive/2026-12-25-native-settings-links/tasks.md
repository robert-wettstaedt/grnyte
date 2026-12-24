# Tasks

## 1. The rows

- [x] 1.1 `expo-intent-launcher` in the native app. The icon `external-link` in the shared icon list, generated for
      both platforms. The message keys `settings_languageSystem` and `settings_opensSystem` in `en.json` and `de.json`.
- [x] 1.2 `src/settings/system.ts` and `system.android.ts`: open the system's language and notification pages for the
      app, with the general page as the fallback.
- [x] 1.3 `src/settings/leaving.tsx` and `leaving.android.tsx`: what a row that leaves the app carries. The "App" row,
      the line below the section and the "Notifications" row in `SettingsForm`, with its stories.
- [x] 1.4 The notification card on the temporary Profile screen opens the notification page.

## 2. Check it

- [x] 2.1 A new Android debug and Release build with the module. On the Android phone both rows open the right
      page in the debug and in the Release build.
- [x] 2.2 `/grnyte-verify-native` for the changed page: light and dark, English and German, the largest text, the
      accessibility tree and TalkBack, on the iPhone simulator and the Android phone.
- [x] 2.3 Prettier, eslint, vitest, the typecheck, `lint:unused`, `lint:duplication`, `lint:health`.

## Discovered

- [you] On a real iPhone with a new build: does each row land on the app's page, and does that page offer the
  language with only one language on the phone? The simulator does not show it.
