# Tasks

## 1. Split the selects

- [x] 1.1 Subtract first: in `settings/+page.svelte`, `onLanguage` drops the `updateUserSettings` call, its `try/catch` and the comment block that explains writing both; it becomes `setLocale` alone.
- [x] 1.2 Tests first, each seen red, in `settings/page.svelte.test.ts`: changing Language calls `setLocale` and writes nothing; the new select shows a stored `de`, and English when none is stored; changing it sends only `{ contactLocale }` and does not call `setLocale`; a value changed on another device shows while the page is open.
- [x] 1.3 Test first, seen red, in `parity.test.ts`: `toUser` maps a synced `contact_locale`, and gives English for a missing or unknown one.
- [x] 1.4 `UserSettings` gains `contactLocale`; `toUserSettings` fills it through `contactLocale()`.
- [x] 1.5 Add the **Email and notification language** `SettingSelect` under Language, writing through `updateUserSettings` with `createWanted`.
  - Apply note: `SettingSelect` keeps its width from `md` up, so a long label no longer narrows one select beside the others.
- [x] 1.6 i18n: reword `settings_languageHint`; add `settings_contactLanguage` and `settings_contactLanguageHint` in `en.json` and `de.json`.

## 2. Verify

- [x] 2.1 Sweep over the touched paths: prettier, eslint, vitest `browser` project, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 2.2 Drive `/settings` at 375x667 and 1280x800, light and dark, en and de: switching the UI language leaves `contact_locale` unchanged; changing the email and notification language changes `contact_locale` and not the UI, and shows in a second signed-in window.

## Discovered

- [ ] [you] Check on a device with push enabled that the next push and the next re-authentication code mail follow the new value. A sandboxed dev server sends neither; the senders were read and unit tested, not driven.
- [x] The re-authentication code mail falls back to English when no `contact_locale` is stored, like push and the digest.
- [x] An invitation to an account with no stored language goes out in English; an address without an account still gets the inviter's language. `resolveContactLocale` asks the existing `account_for_email` beside `contact_locale_for_email`, so no migration.
- [x] With nothing stored the select shows English and picking English writes nothing; accepted, since English is then what the account gets.
- [ ] [you] The full `browser` vitest project fails a different PowerSync or Modal test on each run and passes each file alone; seen with and without this change's dev server running.
- [x] Accepted: a contact language picked right before a UI language switch can be lost on a slow connection: `setLocale` reloads the page while the write is still waiting to send. Grade scale and units had the same exposure before.
