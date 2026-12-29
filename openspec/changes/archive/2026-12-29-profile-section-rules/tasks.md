# Tasks

Each new test runs first and is seen red. A new test for a rule that moves
unchanged is seen red by breaking the rule for one run. Moved tests stay as they are, apart from imports and the casts they no longer need. Reads are tested on a
device database (`deviceDatabase`).

Seams: the shared rules as functions, the statement with `routeRowsOf` on a device database, `rowsState`. The hook has none (no component runner).

Removed on the way: the casts to `UserAscentDetail` in the moved tests, comments longer than two lines, the web's `type/status.ts`, `summary/projects.ts` and
`summary/sessions.ts`.

## 1. Shared rules

- [x] 1.1 Create the shared `summary/status.ts` with its test from the web's `type/status.ts`, delete the web's two files, export
      `AscentType` on from the web's `model/dto.ts`, import the rule in `model/resources.svelte.ts`, `summary/stats.ts` and `ProfileView.svelte`. Verify: the moved
      test and the web's typecheck.
- [x] 1.2 Create the shared `summary/grades.ts` with `gradeCounts` and `routeGrades`, move the `gradeCounts` tests, leave `deriveStats` with its
      test in the web's `summary/stats.ts`. New test: a route flashed and then repeated counts among the sends and not among the flashes. Verify: both
      test files and the web's typecheck.
- [x] 1.3 Move `projects.ts` with its test to the shared `summary/`, import it in `accolade.ts` and `ProfileView.svelte`. Verify: the moved
      test, and `accolade.test.ts` and `accolade.server.test.ts` unchanged and green.
- [x] 1.4 Move `dayCounts` into the shared `days.ts` and delete the web's `summary/sessions.ts`. New test: two ascents on one day and one on another.
      Verify: `days.test.ts` and the web's typecheck.

## 2. Native

- [x] 2.1 Move `logbookState` to `sync/read/missing.ts` as `rowsState`, with its tests. Verify: the native tests and typecheck. - Apply note: `LogbookState` is also imported by `logbook/page/LogbookList.tsx` and `notice.ts`.
- [x] 2.2 `ascents/logbook/logbook.ts`: take the block's select out as a constant, export `placesOf`, add `countedOf`. Verify by test: a logbook read
      from the device database gives the expected counts, projects and days through the shared rules. - Apply note: `countedOf` has no caller in the app before #1848. If `lint:unused` reports it, it gets an ignore with that reason.
- [x] 2.3 Move `numbers.ts`, its test and `useNumbers.ts` into `profile/numbers/`. Verify: the native tests and typecheck. - Apply note: importers are `profile/index.tsx`, `header/figureText.ts` and `useLogbook.ts`.
- [x] 2.4 Create `profile/routes/routes.ts`. Verify by test: name, area and block, community grade and stars; the order of the ids; a route that is gone, one
      without a name, block or area; the photo with the longest line and only that route's; a record of an earlier list; a route drawn on none and one
      whose photo may still come; a record read before the guidebook arrived, which is never drawn on none; the same routes as `ROUTES_BY_ID_SQL`.
- [x] 2.5 Create `profile/routes/useRouteRows.ts` with its `fallow-ignore-file unused-file` (design 4). It only joins the tested rules. Verify: typecheck and `lint:unused`. - Apply note: the comparator compares the record's arrival too, or a route without a photo keeps its older record and waits for good.
- [x] 2.6 Measure as in design 5 with a scratch script and write the times into the pull request. Verify: 50 rows take less than 50 ms.

## 3. Finish

- [x] 3.1 Name the read, `countedOf` and the moved numbers in `apps/native/AGENTS.md`. Verify: no path in it is wrong.
- [x] 3.2 Prettier, eslint, the tests of the three packages for the touched paths, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 3.3 Open the web profile of a seeded account at 375x667 and 1280x800, and a feed card with a claim: pyramid with both filters, a bar's routes,
      projects, calendar and claim are as on `develop`. - Apply note: the profile was opened. That the rules answer as on `develop` was checked by running both versions over 3,000 random logbooks,
      and the claim by its database test: no card on the feed's first page had one.

No new copy. There is no native screen to drive.
