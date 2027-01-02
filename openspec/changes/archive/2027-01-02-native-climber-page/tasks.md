# Tasks

Each new test runs first and is seen red. Components have no runner: rules get Node tests, the pages are checked on devices.

Seams: `person.ts`, `missingNotice`, `noticeOf` and `leadsTo` as functions; the link by `start/routes.test.ts`, the
stack by `start/links.test.ts`.

Removed on the way: the `gap` arm of `Target` with `FeedScreen`'s branch for it and its `notYet` import (2.8, 2.9), the
name and its heading in `ui/gaps.ts` (2.9), and the body of `app/(tabs)/profile/index.tsx`, which moves (2.2).

## 1. Reads

- [x] 1.1 Modify `useLogbook(account?)` and `useNumbers(account?)`: the account to read for, the signed-in one without
      it. Verify: type check; on a device the profile tab shows the same numbers and days as before.
- [x] 1.2 Modify `useOwnTypes(account?)`, and hand the account through `useProjectSections` and `ProjectListPage`.
      Verify: type check; on a device, a project of another person that the reader sent shows that person's attempt.
  - Apply note: built without a second read: `typesOf` the climber's days gives the same types, and `useOwnTypes`
    keeps no watch per visited climber.
- [x] 1.3 Create `person/person.ts` with its test first: from the row of `users.nid` and `missing` of its read, answer
      `loading`, `failed`, `notDownloaded`, `notFound` or the person (name and account).
- [x] 1.4 Create `person/usePerson.ts`: `useSynced('members')` and `useRead` by the key, as `regions/useRegion.ts`.
      Verify: type check; the states on a device (3.3).
- [x] 1.5 Modify `pages/missingNotice.ts`: the entry `user` with `profile_notFound` and `profile_notFoundBody`. Test first.
- [x] 1.6 Modify `ascents/logbook/page/notice.ts` and `LogbookList`, tests first: without `onExplore` the empty notice is
      `profile_noAscents` with no button; a failed read is titled `profile_sessionsFailed`.

## 2. The page

- [x] 2.1 i18n in English and German, sorted: `profile_notFoundBody`, `profile_sessionsFailed`,
      `profile_noOpenProjectsBodyOther`, `profile_noCompletedProjectsBodyOther`. Verify: the catalogue's tests in
      `packages/shared`, and each text in both languages on a device (3.3).
- [x] 2.2 Create `person/ProfileBody.tsx` from the body of `app/(tabs)/profile/index.tsx`, which then uses it.
      Verify: type check, `lint:duplication`; before and after screenshots of the tab are the same.
- [x] 2.3 Create `person/PersonGate.tsx`: the bar's title in every state, then `waiting`, the notice of `missingNotice`
      in `ListNotice`, or its child with the person. Verify: each state on a device (3.3), on the page and on a list page.
  - Apply note: built without a `waiting` element: while the climber is read, the gate hands its child the account
    `NOBODY`, which matches no row, and the page and the list pages show themselves as loading. One tree stays, so
    nothing jumps at the swap, and 2.4 and 2.5 wait the same way. `useLogbook` and `useNumbers` know `NOBODY`.
  - Apply note: `ListNotice` is clear of the bars only inside the page's own `SafeAreaProvider`, and takes `bottom`
    (`useBarInset()`) and `announce` (`useIsFocused()`), as `RouteListPage` gives them.
- [x] 2.4 Create `person/PersonScreen.tsx`: the gate around `ProfileBody`, title "Profile", waiting with `LogbookList`
      at `state="loading"` and an arriving header, "Show all" to `/users/<id>/list/...`. Modify `ProjectListPage`: the texts without "you" for another
      account. Name `ProfileBody`, `PersonGate` and `PersonScreen` in `stories.test.ts` as pages that need the database.
      Verify: `stories.test.ts`; on a device (3.3).
- [x] 2.5 Create the routes under `explore`, `feed` and `profile`: `users/[id]/index.tsx`,
      `users/[id]/list/open-projects.tsx`, `users/[id]/list/completed-projects.tsx`, the lists inside the gate with
      their own title, waiting with `RouteListPage` in its loading state. Test first in `start/links.test.ts`: a start at
      `/feed/users/7` has the feed's first page behind it.
  - Apply note: the waiting `RouteListPage` gets the order menu as `control` too, or the count's line grows at the swap.
- [x] 2.6 Modify `+native-intent.ts`: `/users/<id>` and its list pages go to the tab that shows. Test first in
      `start/routes.test.ts`, beside the route and region cases.
- [x] 2.7 Modify `useAscentRow`: `onClimber` opens the page. Verify: a press on a device.
- [x] 2.8 Modify `FeedScreen` and `feed/card/target.ts`: the person of an entry and an entry about a person open the
      page. Test first in `target.test.ts`.
- [x] 2.8a Modify `map/place/body/PlacePage.tsx`: its opener takes `/users/<id>` with `goTo`, as it takes a route, so
      that the sheet leaves first. Verify: a tap on a mention in a place's description in Explore (3.3).
- [x] 2.9 Remove `user-page` from `ui/gaps.ts` and the `gap` arm of `Target`. Verify: type check, `lint:unused`.
- [x] 2.10 Modify `apps/native/.claude/rules/guidebook.md`: `src/person/**` in its paths, the page, and that a
      profile's lists take the profile's types. Name `src/person/` in the layout list of `apps/native/AGENTS.md`.
      Verify: the rule names modules that exist.
- [x] 2.11 Record the research in `.agents/skills/ux-research/findings/2103-another-persons-profile.md`. Verify: every
      link in it was opened.

## 3. Checks

- [x] 3.1 Prettier, eslint, the native tests, `npm run check -w @grnyte/native`, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 3.2 First look for the owner on an iPhone and an Android phone: every state in a picture, the differences from the web, and a recording of the waiting page becoming the page, with reduced motion too.
- [x] 3.3 `/grnyte-verify-native`: light and dark, English and German, large text, screen readers, offline, and a
      screenshot of each layout (phone and tablet, portrait and landscape). Every state of the spec, on the page and on
      both "Show all" pages. A press in an ascent's row, in the feed and on a mention (on a route's page and in
      Explore's place sheet) opens the page, and back leads to where one came from.
- [x] 3.5 Write into the issue what the next thread needs.

## Discovered

- [ ] [later] #2106 A region's member row leads to the person, as on the web.
- [ ] [later] #2112 A "Show all" list opens blank before its placeholders, and keeps old row heights after a new text size.
- [ ] [later] #1894 The sections of #1851 and #1894 move into `ProfileBody` and take the account, in whichever of
      the two is merged after this change.
