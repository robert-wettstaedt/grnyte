# Tasks

No user-facing copy: no i18n task.

## 1. Baseline at 4x throttle

- [x] 1.1 Measure both builds at 375x667, mobile emulation, 4x CPU throttle, no network throttle: `/feed` then
      `/explore`, timestamps from a hook on `VectorSource.addFeatures` and the PowerSync watch listeners. Recorded in
      `design.md` Context.

## 2. Counts from the block summaries (D1)

- [x] 2.1 Move, do not copy: lift the summary path out of `exploreData.svelte.ts` (`summary`, `keptBySummary`,
      `summaryPhase`, `todo` with ascents and sent routes) into `createSummaryCounts` (`summaryCounts.svelte.ts`, runes need a `.svelte.ts`), which takes the blocks,
      ascents and sent-routes resources. The Zero twin calls it; its tests pass unchanged.
- [x] 2.2 Test first in `exploreData.powersync.svelte.test.ts`: unfiltered and grade-range maps take counts from the
      blocks' `gradeCounts` with `routeMapList` disabled; a tag filter enables it. Red, then wire the PowerSync twin to
      the function from 2.1 with `routeMapList` enabled only when `!fromSummary`. Green.
- [x] 2.3 Delete the `countsUnknown` plumbing D1 leaves dead: both twins, `types.ts`, `Map.svelte`,
      `pickerMapProps.ts`, `layers.svelte.ts` and its test, the `(map)/+layout.svelte` prop.

## 3. Blocks wait for areas (D2)

- [x] 3.1 Test first: while the areas read is loading, `blocks` is empty; once areas answer, blocks appear. Red, then
      green.
- [x] 3.2 Gate `blocks` in `exploreData.powersync.svelte.ts` on area rows on hand (not the phase: see D2), with a test for the first-sync case.

## 4. Shared map watches (D3)

- [x] 4.1 Test first in `src/lib/powersync/resource.svelte.test.ts`: a shared `sqlResource` mounted a second time
      answers in its first flush from the open watch's `state.data`, with no new `watch()` and no read; unmounting
      leaves the watch open; a new database instance gets a new watch. Red, then green.
- [x] 4.2 Add `opts.shared` to `sqlResource`: `WeakMap` keyed by the database, entry keyed by the existing `key`,
      seed from `state`, unregister only the listener on unmount.
- [x] 4.3 Opt `blockMapList` and `areaMapList` into `shared`.

## 5. Verify

- [x] 5.1 Repeat 1.1 on the PowerSync build: one draw on a warm return, markers grouped and counted in the first
      draw after a reload, and no `EXPLAIN` on a warm return; record before and after in `design.md`. Then one run on an
      Android phone (done on the dev build, not a production preview). Also time a cold open behind a sheet with and
      without the 1.5 s sheet-first wait (`exploreData.powersync.svelte.ts` `patient`); kept: see `design.md` Result.
- [x] 5.2 Drive the PowerSync build at 375x667 and 1280x800: unfiltered map, grade range, "not sent yet", a tag
      filter, search, an area sheet opened from a cold load (the `patient` guidebook wait), sign out and in as another
      user (no markers from the first account). Spot-check the Zero build's map is unchanged.
- [x] 5.3 Sweep over the touched paths: `npx prettier --write`, `npx eslint`, `npx vitest run --project browser`,
      `./node_modules/.bin/svelte-check --tsconfig ./tsconfig.json`, `npm run lint:duplication`, `npm run lint:unused`,
      `npm run lint:health`.
