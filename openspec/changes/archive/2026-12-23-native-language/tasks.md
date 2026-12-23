Seams under test: `followSystem` with the phone's languages mocked, the shared formatters on the polyfills with Node's own
APIs removed, `message` and `subjectLine` after a switch, and `appConfig`.

## 1. Remove first

- [x] 1.1 Delete both hand-written `fill` functions, the English-only plural in `src/auth/message.ts`, and the count
      stand-in of the temporary sign-out button.

## 2. Language (F2.1), test first

- [x] 2.1 `paraglide.mjs` compiles the catalogue for Metro, Vitest and `npm run check`.
- [x] 2.2 `src/i18n/locale.ts`: the first system language grnyte ships, else English; read again on a change.
- [x] 2.3 What shows text is keyed by the language; what holds state or opens the database is not. The background task reads it for itself.
- [x] 2.4 Every screen, notification and refusal reads `m.key()`. No text is read when a file loads; ESLint holds that.
- [x] 2.5 `app.config.ts` declares English and German to both platforms.

## 3. Intl (F2.2), test first

- [x] 3.1 `src/i18n/intl.ts` loads the four polyfills before anything formats.
- [x] 3.2 `src/i18n/formats.stories.tsx` shows every shared format, or the exception in its place.

## 4. Verify

- [x] 4.1 iOS Release build, by launch language: German shows German, French shows English, French then German shows
      German, German in dark. Read on the welcome screen.
- [x] 4.2 Android phone, Release build: every shared format is right in English and German. `Locale`, `PluralRules`,
      `ListFormat` and `RelativeTimeFormat` come from the polyfills, `Collator`, `DateTimeFormat` and `NumberFormat` from
      the engine. The app language changed in the system's setting shows on return, in the same process, with the open
      tab and the synced data kept: German, French (English), French then German (German), system default.
  - Apply note: Storybook's own controls panel crashes in a Release build, so the story's component was shown by a
    temporary entry in its place.
- [x] 4.3 Sweep over the touched paths, and the bundle size the change adds (in `proposal.md`).

- [x] 4.4 Every screen in German on both platforms, those that landed after 4.1 and 4.2 included: the map's search,
      filter, layers and credits, the notification card, toasts, refusals and dialogs. Debug builds; the layers,
      credits and filter also at the largest text size.
  - Apply note: on Android at the largest text size, "Zurücksetzen" and "Anwenden" leave the filter's title no room.

## Discovered

- [x] iOS: a language change in the Settings app shows on return, and `formats.stories.tsx` is right in both languages.
- [x] Hermes on iOS ignores the `unit` of `style: 'unit'` and converts to the region's own (1.5 km read "0.932mi"), so
      `packages/shared/src/i18n/units.ts` writes the unit by hand, as `count.ts` does.
- [later] #1510 A language change empties an open form, and a save running then leaves an empty form behind.
