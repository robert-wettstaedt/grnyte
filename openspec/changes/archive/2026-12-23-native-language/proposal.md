## Why

The native app is English only: it reads the catalogue's English JSON and fills places by hand, and Hermes lacks four
`Intl` APIs the shared formatters use. Issue 1301 brings the language runtime of `openspec/changes/add-native-app/`
(design decision 19).

## What Changes

- The app compiles its own Paraglide runtime from the shared catalogue, before Metro, Vitest and the typecheck run.
- It speaks the first of the system's languages for the app that grnyte ships, else English, and follows a change
  without a restart.
- Both platforms offer English and German for grnyte in their per-app language setting.
- `Intl.Locale`, `PluralRules`, `ListFormat` and `RelativeTimeFormat` are filled in with English and German data.
- A story shows every shared format on the device's engine.
- ESLint refuses a message called when a file loads, which would keep the start language.

One difference from decision 19: it reads the first system language only. This takes the first one grnyte ships, as the
web app does and as both systems resolve their own dialogs, so a phone in French, then German gets German.

Not in this change: the settings row that opens the language setting and `Accept-Language` on the API calls (#1271), the
grade scale default by language (#1435), native bindings for the shared formatters beyond "3 hours ago" in the media viewer
(they come with the first screen that shows a date or a distance).

## Capabilities

### Modified Capabilities

None. The requirement is `navigation/native-tabs`, "Settings leave out what the system already offers", in
`add-native-app`.

## Impact

- `apps/native`: `paraglide.mjs`, `src/i18n/`, `app.config.ts`, `src/app/_layout.tsx`, every file that read the English JSON.
- Dependencies: `expo-localization` (a native module, so a new native build), four `@formatjs` polyfills,
  `@inlang/paraglide-js` for the build.
- Bundle, iOS, minified and without debug info: 5.66 MB to 7.01 MB, compressed 2.35 MB to 2.78 MB. Of the 435 KB
  compressed, the messages in two languages are 175 KB and the polyfills 260 KB. Android adds the same within 1%.
