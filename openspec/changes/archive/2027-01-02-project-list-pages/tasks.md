# Tasks

Each new test runs first and is seen red. Components have no runner: rules get Node tests, the pages are checked on devices.

Seams: `derivedState` as a function; the routes by `start/links.test.ts`.

Removed on the way: the stub and its name in `ui/gaps.ts` (2.3), the second half of `rowsState` that `derivedState` now answers (1.1).

## 1. Rules

- [x] 1.1 Add `derivedState` to `sync/read/missing.ts`, with its test first: `loading`, `notDownloaded` and `failed` win over rows that are there;
      `rows` and `empty` only once nothing is missing. `rowsState` uses it.
- [x] 1.2 Modify `useLogbook`: a new field `derived(count)`, `derivedState` of the logbook's read for a list of `count` rows derived from all days.
      `state` stays as it is, for the days themselves; the page of 2.2 takes `derived`, never `state`. Verify: type check, and on a device with
      `synced` turned to `false` by a temporary edit while days are there: the page shows placeholders, and with `offline` true "Not downloaded".
  - Apply note: the page comes with 2.2, so the device part runs then.
- [x] 1.3 Move the modules of the order into `profile/projects/order/`, and the lists' titles into `sections.ts`. Verify: tests and type check.

## 2. The pages

- [x] 2.1 i18n: `profile_noOpenProjects`, `profile_noOpenProjectsBody`, `profile_noCompletedProjects`, `profile_noCompletedProjectsBody` in English and
      German, sorted. Verify: the catalogue's tests in `packages/shared`, and both notices in both languages (3.4).
  - Apply note: a completed project needs more than two sessions up to its first send, so its text may not promise one for any send.
- [x] 2.2 Create `profile/projects/ProjectListPage.tsx`, `app/(tabs)/profile/list/open-projects.tsx` and `completed-projects.tsx`. The page is named in `stories.test.ts` as a page that needs the database. Test first in
      `start/links.test.ts`: a start at either has the profile's first page behind it.
- [x] 2.3 "Show all" opens the page of its list; remove `profile-route-list` from `ui/gaps.ts`. Verify: type check, and a
      press on each row on a device (3.4).
- [x] 2.4 Name the pages in `apps/native/.claude/rules/guidebook.md`. Verify: the rule names modules that exist.
- [x] 2.5 Record the research in `.agents/skills/ux-research/findings/2092-project-list-pages.md`. Verify: every link in it was opened.

## 3. Checks

- [x] 3.1 Prettier, eslint, the native tests, `npm run check -w @grnyte/native`, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 3.2 First look for the owner on an iPhone and an Android phone: every state in a picture, and the differences from the web.
- [x] 3.3 Motion in a recording on both systems, with reduced motion too: another order on the page.
- [x] 3.4 `/grnyte-verify-native`: light and dark, English and German, large text, screen readers, offline, and a screenshot of each layout (phone and
      tablet, portrait and landscape). "Show all" opens both pages, and an order chosen on a page shows on the profile.
  - Apply note: the menu stands in the loading list too, which makes room for another one once the logbook is whole. Look at a menu that is open then.

## Discovered

- [x] In the largest text the order menu covered the placeholder of the count: `RouteList` gives it a width of its own. Seen on an
      iPhone before and after.
- [x] The regions page had the rule of `derivedState` a second time (`membersState`): it calls `derivedState` now. Its cases are in
      `missing.test.ts`.
