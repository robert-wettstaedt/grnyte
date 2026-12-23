# Shared guidebook copy

## Why

The app's guidebook building blocks are built side by side and share a few texts. With the texts in the
catalogue first, no two of them add the same one under different names.

## What changes

The shared catalogue gets three texts, in English and German:

| Key                   | English                 | German                   | Used by                          |
| --------------------- | ----------------------- | ------------------------ | -------------------------------- |
| `common_position`     | `{position} of {total}` | `{position} von {total}` | the sibling pill (#1324)         |
| `common_showDistance` | Show distance           | Entfernung anzeigen      | the distance line (#1336)        |
| `common_notBuiltYet`  | Not built yet.          | Noch nicht verfügbar.    | entries of later screens (#1326) |

`common_notBuiltYet` stands beside `common_comingSoon` ("Coming soon."), because decision 32 asks for a notice
that says the screen is not built, to developers and testers, and promises nothing.

The placeholders' loading announcement needs no key of its own. The catalogue already has it as
`common_syncing` ("Loading…", "Wird geladen…"), which the PWA uses as its general loading status. `media_loading`
holds the same words, so a new key would be the third. The placeholders (#1323) keep reading `common_syncing`.

The plan is `add-native-app`, design decision 19, reviewed there. This change adds no requirement of its own,
so it carries no spec. The test that both languages hold the same keys exists
(`packages/shared/src/i18n/messages.test.ts`).

## Non-goals

The components that show the texts, and any text of a single screen. The PWA reads none of the new keys.

The issue's check of both languages on a device: no screen shows these texts yet, so there is nothing to look
at. #1323, #1324, #1326 and #1336 each check their own text on both phones and in both languages.
