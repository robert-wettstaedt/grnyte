# Split the email and notification language from the UI language

## Why

Settings > App has one language select. It sets the UI language of this device (the Paraglide cookie) and also
writes `user_settings.contact_locale`, the language grnyte writes to the account in. The native app takes its UI
language from the system and gives the account language its own setting. With one select on the web, someone who
chose English mail in the app gets German mail the next time they switch the web UI to German.

## What changes

- The **Language** select calls only `setLocale`. It no longer writes `contact_locale`. Its hint says it is for
  this device.
- A new **Email and notification language** select in the same section writes `contactLocale` through the existing
  `updateUserSettings` write, with the grading-scale select's `createWanted` pattern. It shows the stored value, or
  English when none is stored, which is what grnyte sends then.
- Its hint names what it reaches: push notifications, the digest and the emails grnyte renders itself. Sign-up,
  password-reset and email-change mails stay English (GoTrue templates), so the hint does not promise them.
- The client's `UserSettings` gains `contactLocale`, mapped from the already synced `user_settings.contact_locale`
  through the existing `contactLocale()` fallback in `$lib/ui/i18n/message`.

Touches: route `/settings`, entity module `membership/user` (`model/dto.ts`, `model/mapper.ts`), table
`user_settings` (read only, already synced), messages `settings_languageHint`, `settings_contactLanguage`,
`settings_contactLanguageHint`.

## Client-breaking

None. No schema, mutator, remote function, route or `manifest.id` change. A tab loaded before the deploy keeps the
old select until reload and writes both values as today.

## Non-goals

- Sign-up: the profile step still seeds `contact_locale` from the request's language.
- Translating GoTrue's own mails.
- Any native app code.
