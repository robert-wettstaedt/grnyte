# Tasks

## 1. The settings write

- [x] 1.1 Test first, on the queue harness: `settingsQueue.apply` writes only the fields the args carry to the
      account's `user_settings` row (`unitSystem: null` clears it), and does nothing without a row. Seen red.
- [x] 1.2 `packages/shared/src/entities/membership/user/queue.ts`: the entry. `nativeQueueable` in the shared queue
      list: the shared mutators plus `users.updateSettings`; `start.ts`, `native.ts` and `refusals.tsx` read it. Note
      on the mutator that the native app calls it from build 0.1.0.

## 2. The page

- [x] 2.1 The message key `settings_languageContact` in `en.json` and `de.json`.
- [x] 2.2 `src/settings/SettingsForm.tsx` with its stories, and `(tabs)/profile/settings.tsx`, which reads the
      settings row and queues a choice.
- [x] 2.3 `src/settings/SettingsButton.tsx`: the settings button in the Profile root's top bar.

## 3. Check it

- [x] 3.1 `/grnyte-verify-native` on the simulator and, once, on the Android phone: light and dark, English and
      German, landscape, the largest text, the accessibility tree and TalkBack. A choice of units reached the
      database. Not seen on a device: a choice made offline arriving later, which the queue's own tests cover.
- [x] 3.2 Compare with the PWA's settings page and list every difference as fixed, on purpose or open.
- [x] 3.3 Prettier, eslint, vitest, the typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 3.4 `apps/native/AGENTS.md`: `src/settings/` in the layout.
