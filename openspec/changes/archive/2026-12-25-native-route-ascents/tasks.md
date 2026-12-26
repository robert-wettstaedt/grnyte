# Tasks

Paths are under `apps/native/src/` unless they start with `packages/` or `apps/`. A task that names a test writes it first
and sees it fail. The row itself is the change `native-ascent-row`.

## 1. Subtract

- [x] 1.1 Move `splitAscents` and its test from the web's `ascent/summary/list.ts` to
      `packages/shared/src/entities/logbook/ascent/list.ts`; the web imports it. Verify: the test passes there, and the web's
      typecheck.

## 2. Rules, no device

- [x] 2.1 `ascents/list/filter.ts`: choices with counts, filtered rows, and what the page shows (loading, not found, empty,
      rows). Test first.
- [x] 2.2 `ascents/list/items.ts`: the sections with their headings. Test first.
- [x] 2.3 `pages/onTab.ts`: a page's path on the tab that shows. Test first.
- [x] 2.4 `account/reader.ts`: the reader's id, grade scale, units and what they may do per region. Test first.

## 3. Messages

- [x] 3.1 New keys in `en.json` and `de.json`. Verify: the message test of `packages/shared`.

## 4. The list

- [x] 4.1 `ascents/list/AscentList.tsx` with stories: both sections, only own, only others', none, loading, not found.
- [x] 4.2 `ascents/list/TypeFilter` for each platform.
- [x] 4.3 `ascents/screen/AscentsScreen.tsx`, the route files under each tab, `ascents/[id]`, `user-page` in `ui/gaps.ts`,
      and an entry on the debug screen.
- [x] 4.4 The motion of design section 5.

## 5. Checks

- [x] 5.1 `/grnyte-verify-native` on phones: both themes, English and German, landscape, text sizes, the accessibility tree
      on iOS and TalkBack, which also opens a row. Holding an open note: copies on iOS, keeps the row open on Android.
- [x] 5.2 The same page on a tablet, upright and sideways, light and dark.
- [x] 5.3 Recordings of the motion on iPhone and Android, with reduced motion too.
- [x] 5.4 Screenshots of every state on iPhone and Android, light and dark.
- [x] 5.5 Compare with the PWA page once more and bring design section 6 up to date.
