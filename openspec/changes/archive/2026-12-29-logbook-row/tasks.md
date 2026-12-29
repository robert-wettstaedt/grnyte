# Tasks

Paths are under `apps/native/src/` unless they start with `apps/`.

## 1. Take out what both rows share

- [x] 1.1 Screenshots of the feed's ascent and place stories on iPhone from the code before the change. The files are the same
      for both platforms, so one shows it.
- [x] 1.2 Create `ascents/logbook/spoken.ts` with `opinionOf`, taken out of `spokenAscent` in `feed/ascent/rules.ts`. The feed's
      tests stay green unchanged.
- [x] 1.3 Create `ascents/logbook/Opinion.tsx` with a story and draw it in `feed/ascent/AscentItem.tsx`. `AscentItem` still
      decides whether there is a foot: its bare story has no arrow.
- [x] 1.4 Modify `feed/rows/NameLine.tsx` and `useNameLine.ts`: `entity` narrows, `detail` is `UNSPOKEN`, `waiting` with a story.
      The typecheck passes without a change in the feed.

## 2. Rules, no device

- [x] 2.1 Add `spokenLogbook` to `ascents/logbook/spoken.ts`. Test first, seen red: the full sentence, two grades, no opinion, a
      route without a name, waiting to upload, German.
  - Apply note: another choice of whose grade the closed row shows changes this sentence, the spec and design 5.

## 3. The row

- [x] 3.1 Create `ascents/logbook/LogbookRow.tsx` with a story per state: closed, open, toggling, bare, no opinion, no grade, long name, long place, no place,
      without a name, long note, photos, waiting to upload, each type, first, between and last of its group. `RowActions` gets a story too, now that another folder draws it.
- [x] 3.2 Name the folder in `apps/native/AGENTS.md`.

No new copy: every word has a message already.

## 4. Verification

- [x] 4.1 Prettier, eslint, the native tests and typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 4.2 `/grnyte-verify-native` with the stories of the row. iPhone: every state, portrait and landscape, light and dark, English
      and German, large text, VoiceOver's tree. Android phone: the day, open, dark, long texts, font scale 2.0, the
      accessibility nodes (TalkBack's speech was not listened to). iPad and foldable: the day in every position.
- [x] 4.3 A recording of opening and closing on both platforms, a double tap and reduced motion included.
- [x] 4.4 The feed's stories look as in 1.1.
