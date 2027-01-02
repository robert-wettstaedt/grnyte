# Tasks

Each new test runs first and is seen red. Components have no runner: rules get Node tests, the look is checked in Storybook and on devices.

Seams: `listLinks` and `listNotice` as functions; `RouteList` by its stories; the routes by `start/links.test.ts`.

Removed on the way: the private placeholder row of `RouteCard` (1.2), and three `fallow-ignore-file` comments whose files get a user (1.5).

Written first and seen red: the tests of 1.1, 1.3, 1.4 and 2.3.

## 1. Rules

- [x] 1.1 Create `profile/routes/list/near.ts` with its test: the first two steps before the list reports; a screen in the middle reads its step and
      one on either side; the same ids for two screens in one step; the end of the list; an empty list.
- [x] 1.2 Move the placeholder row out of `RouteCard` into `profile/routes/list/waitingLink.tsx`, keyed by the caller. Verify the card's loading story
      against `develop`.
- [x] 1.3 Create `profile/routes/list/links.ts` with its test: one link per id in the ids' order; a row that is read is `cardLink`'s; one that is not
      is a placeholder with the key the row will have.
- [x] 1.4 Create `profile/routes/list/notice.ts` with its test: nothing for rows and while loading; the list's words when empty; "not downloaded" and
      the error with a retry; rows that cannot be read while there are ids.
- [x] 1.5 Modify `favorites/useFavorites.ts`: `routesState`, from `rowsState` with only the routes counted (design 2). Verify with the cases of
      `sync/read/missing.test.ts` that cover it, and on the device in 3.4: a favorite block without a favorite route shows the notice.
  - Apply note: the test does not reach the hook. On the device, during a first sync with a favorite block and a favorite route, placeholders show
    and not "0 routes"; and with only a block left, the notice shows (both in 3.4).
  - Apply note: remove the `fallow-ignore-file unused-file` comment of `useFavorites.ts`, `useFirstAscents.ts` and `useRouteRows.ts` once the page
    uses them.

## 2. The list and the page

- [x] 2.1 Create `profile/routes/list/RouteList.tsx` with stories: 500 rows, a few rows, placeholders, a control at the end of the count's line, a
      route that leaves, one that joins, another order, the long German title's count.
  - Apply note: `PlaceCell` gets an importer outside its folder and has no story: name it in `NO_LOOK` of `stories.test.ts`.
  - Apply note: loading placeholders that become rows must not count as arrivals, or all rows fade in late: another `key` for the loading list, as
    `RouteCard` does.
  - Apply note: hide a single placeholder row from a screen reader in `renderItem` (`UNSPOKEN`): `LinkRow` without a name is still a button.
- [x] 2.2 Create `profile/routes/list/useNearRows.ts` and `RouteListPage.tsx` (design 2, 3), named in `stories.test.ts` as a page that needs the
      database. Verify: `stories.test.ts` passes, and the export of both platforms in 3.1 resolves every import.
  - Apply note: look at `LoadingScreen` for what a screen reader hears while the page loads, and use it if it fits a list page.
- [x] 2.3 Create the routes `profile/list/first-ascents.tsx` and `favorites.tsx`. Test in `start/links.test.ts`: a start at either has the profile's
      first page behind it.
- [x] 2.4 i18n: `profile_noFavoriteRoutes`, `profile_noFavoriteRoutesBody` and `profile_noFirstAscentsBody` in English and German, sorted. Verify:
      the catalogue's tests in `packages/shared`, and both notices read on a device in both languages (3.4).
- [x] 2.5 Name the page in `apps/native/.claude/rules/guidebook.md`. Verify: the rule names files that exist.
- [x] 2.6 Add what the research found to `.agents/skills/ux-research/findings.md`, with its sources. Verify: every link in it was opened.

## 3. Checks

- [x] 3.1 Prettier, eslint, the native tests, `npm run check -w @grnyte/native`, `lint:unused`, `lint:duplication`, `lint:health`, and an export of
      both platforms.
- [x] 3.2 First look for the owner on an iPhone and an Android phone, with every difference from the web and the questions of design 10.
- [x] 3.3 Motion in a recording on both systems, with reduced motion too: a route leaves, one joins, another order (design 5).
- [x] 3.4 `/grnyte-verify-native` in full: light and dark, English and German, the largest text, VoiceOver, TalkBack, reduced motion, offline, and a
      screenshot of each layout (phone and tablet, portrait and landscape).
  - Result: not checked are the smallest iPhone, landscape and German in the worst case on Android, the foldable's postures on Android, and
    offline on a device (the notice's rules have tests and the stories show its states). VoiceOver: tree checked, speech not heard.
- [x] 3.5 Scrolling measured in a Release build on an Android phone with a list of several hundred routes (design 11).
  - Result: the step reads of 1.1 and 2.2 left the list blank after a fling, so `near.ts`, its test and `useNearRows.ts` are removed and the page
    reads all rows in one go (design 11).

## Discovered
