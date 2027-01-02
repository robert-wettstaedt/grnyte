# Tasks

Each new test runs first and is seen red. Components have no runner: rules get Node tests, the page is checked on devices.

Seams: what the count line shows (`countOf` in `all/`, a function with a Node test, first and red), and the route by `start/links.test.ts`.

Removed on the way: `MoreDays.tsx` and the `count` state of `LogbookList` (2.2). `common_showMore` stays, the web app uses it.

## 1. The page

- [x] 1.1 Trial, before anything else: `CellsContext` carries `keys` and `slides` in place of `cells` (`PlaceList` and `RouteList` hand `keys`), and
      create `ascents/logbook/page/all/SessionList.tsx` with a story that builds 66 days in `render`. Verify on an iPhone and an Android phone:
      the story scrolls, a row opens where it is and the rows below slide. Fallback: no slide on a toggle, with `slides` taken out again; then section 5 of `design.md`, the
      requirement "The page of all sessions moves only what changes" and its scenario "A row opens" say that the rows below stand at their new
      places at once. Also verify the tests
      of `map/place/list/`, and that the place list and a route list still slide and fade as before.
  - Apply note: on iOS, look at the page between two rows of a day while they close up (`design.md`, section 6).
- [x] 1.2 i18n: `profile_sessions` ("Sessions") in English and German, sorted. Verify: the catalogue's tests in `packages/shared`.
  - Apply note: `profile_sortSessions` has the same word but names an order, so the title gets its own key.
- [x] 1.3 Create `ascents/logbook/page/all/SessionListPage.tsx` and `app/(tabs)/profile/list/sessions.tsx`; name the page in `stories.test.ts` as a
      page that needs the database. Test first in `start/links.test.ts`: a start at the page has the profile's first page behind it. Verify: every
      state of `design.md`, section 3, on a device.
  - Apply note: the page hands the rows `onRoute`, and `AscentList` the count's placeholder as its `header` while it loads.

## 2. The profile

- [x] 2.1 `SeeAllRow` takes `alone`: a group by itself. A story for it. Verify: the story on an iPhone and an Android phone.
- [x] 2.2 `LogbookList` shows six days, then `SeeAllRow` when there are more, with the number of ascents once `whole`; new props `onAll` and
      `whole`, which `profile/index.tsx` hands in the same edit (`onAll` pushes `/profile/list/sessions`). `MoreDays.tsx` and the `count` state go;
      `DAYS` stays as the limit. Its stories follow. Verify: type check, the stories, and a press on the row on a device.
  - Apply note: the footer part has a fixed key and `leaves: true`, or it is gone at once when the seventh day goes.

## 3. Docs

- [x] 3.1 Name the page in `apps/native/.claude/rules/guidebook.md`, and change the sentence on `AscentList` in `apps/native/AGENTS.md`, which
      names "Show more". Verify: both name modules that exist.
- [x] 3.2 Record the research in `.agents/skills/ux-research/findings/1894-all-sessions-page.md`. Verify: every link in it was opened.

## 4. Checks

- [x] 4.1 Prettier, eslint, the native tests, `npm run check -w @grnyte/native`, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 4.2 First look for the owner on an iPhone and an Android phone: every state in a picture, before and after of the profile side by side, and
      the differences from the web.
- [x] 4.3 Motion in a recording on both systems, with reduced motion too: a row opens and closes, an ascent is deleted, a day's last ascent is
      deleted, "Show all" comes and goes.
- [x] 4.4 `/grnyte-verify-native`: light and dark, English and German, the largest text, screen readers, offline, and a screenshot of each layout
      (phone and tablet, portrait and landscape).
- [x] 4.5 In a release build on the Android phone with more than 200 ascents: the page scrolls without losing its place, and "back" from a route
      and from the edit form returns to the same row.

## Discovered

- [x] [later] #2116 The grade badge in a logbook row is cut off at the largest text size on Android.
- [ ] [you] Not recorded or heard, for the owner to ask for before the merge: reduced motion on the iPhone (recorded on Android only, both
      read the same setting in JavaScript), a day's last ascent deleted in the real app (shared data; seen in the story), TalkBack's speech
      (the tree was read), and "back" from the edit form in the release build (driven in the debug build).
