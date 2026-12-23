# Tasks

Paths are under `apps/native/src/` unless they start with `packages/` or `apps/`. Every task that names a test writes
it first and sees it fail. Moved code keeps its tests, which move with it. "Both checks" are `npm run check` in
`packages/shared` and the web's typecheck. New files are marked in the design.

## 1. Shared rules (web behaviour unchanged)

- [x] 1.1 Move `narrow.ts`, `summary.ts` and the types and `isParsedFilterActive` of `filter.ts` to
      `packages/shared/src/map/explore/`. Verify: their tests pass there; both checks.
- [x] 1.2 `own.ts` from `filteredRoutes.svelte.ts`, which then calls it. Test first: sent, attempted only, both,
      neither, and favourites on top of each.
- [x] 1.3 `parameters.ts` from `filterParameters`. Test first: one parameter per placeholder of `ROUTE_MAP_SQL`,
      `null` for what is off, lists as JSON.
- [x] 1.4 Move `label.ts`, with `Grade` and `GradingScale`, to `packages/shared/src/entities/guidebook/grade/`.
      Verify: its test passes there; both checks.
- [x] 1.5 `range.ts` beside it from `GradeRange.svelte`, which then calls it. Test first: a grade between two rungs, a
      bar over a rung of several grades, an upper bound takes the last grade of its rung, a full range is no filter.
- [x] 1.6 Move `groupFirstAscensionists`, the locale passed in. Test first: one person in two regions is one entry with
      both ids; order by the locale.
- [x] 1.7 Move the tags of a region. Test first: a stored list with one unusable entry keeps the others; no list gives
      the defaults; two regions with one word give it once.
- [x] 1.8 `packages/shared/src/map/focus.ts` from `cameraTarget.ts`, which then calls it. Verify: the web's
      `cameraTarget.test.ts` passes unchanged.

## 2. Camera rules, in Node tests

- [x] 2.1 `map/camera/view.ts`. Test first: a box fills the free part at the computed zoom; `maxZoom` holds; uneven
      padding moves the centre; zooms convert both ways; two moves in a row build on each other; a move before the map
      is mounted sets the first view; `isFraming` holds until a move's duration has passed.
- [x] 2.2 `markers/selection.ts` returns its boxes only. Its tests run through `createCamera().reveal`.

## 3. Camera on the map

- [x] 3.1 Log `userInteraction` for hand moves (iOS: pan, pinch; Android: pan, double tap) and a move by the app, and write the
      result into the design's last paragraph of section 1.
- [x] 3.2 `MarkerMap` measures, mounts framed, and feeds the camera by the table in the design; `MapScreen` loses its
      bounds. Verify on the simulator: the first frame is framed; a tap reveals. A pan that stays after a sync is under Discovered.
- [x] 3.3 `MapButton` with its story takes the place of `LayersButton`. Verify: the layers sheet opens from it.
- [x] 3.4 Zoom buttons and `maxZoom`. Verify: at the last zoom the markers still draw on Android.
- [x] 3.5 `MapScreen`: "Show on map" in the stand-in sheet, and a place opened by the route's `place` parameter.
      Verify: "Show on map" on both platforms. The links are listed under Discovered.

## 4. Narrowing

- [x] 4.1 `placesOf` takes a narrowing. Test first: a filter drops a block and its area's count follows; a search
      matches a block, an area by description and a route; the open block stays; the blocks of an open top area three
      levels up stay in a crowded region; a region of three levels that is not crowded still draws the area over the
      sector; parking stays; no match gives an empty list.
- [x] 4.2 `map/explore/matches.ts`. Test first, on `@powersync/node` with `ROUTE_MAP_SQL`: a grade range
      without any route row; "to do" with the sent routes' rows only, where an attempt subtracts nothing; tags, favourites, projects, a route without a grade.
- [x] 4.3 `map/explore/state.tsx` and `useMatches.ts`; `usePlaces` uses both and tells "not read yet" from "nothing
      matches". Verify on the simulator with 6.x: a search without a match keeps map, field and camera.

## 5. Left by the markers

- [x] 5.1 Outlines their marker covers are not drawn. Test first in `features.test.ts`: small under its marker, large
      enough, small with its marker handed over, and small before its marker shows, where the preview stays.
- [x] 5.2 `settled` in `placeNames` becomes a side. Test first, in the shared package: a name avoids one held on the
      right of its marker. The web passes "below"; its `layers` and `styles` tests still pass.
- [x] 5.3 Names that always show make room for the selected name. Test first in `names.test.ts`: a name in its way
      takes another side and avoids a neighbour held on the right; one further off, above its marker, stays there.

## 6. Controls, a story for each

- [x] 6.1 `SheetPage` subtitle and actions.
- [x] 6.2 `fields/Section.tsx` and `fields/Chips.tsx`.
- [x] 6.3 `fields/Rating.tsx` and `fields/FirstAscensionists.tsx`.
- [x] 6.4 `fields/GradeRange.tsx`. Test first, in `range.test.ts` of task 1.5: a thumb snaps to the nearest rung, thumbs never
      cross.
- [x] 6.5 `FilterSheet` and `app/map-filter.tsx`. Verify: count and bars show with no filter on; Apply, Reset, and a
      swipe away that changes nothing.
- [x] 6.6 `SearchField` and `NarrowedNote`, placed in `MapScreen`. Verify: the four texts, the clear control, and
      "Loading map…".

## 7. On devices

- [x] 7.1 Time a filter and a search on `Volume Test`, on the simulator and the phone.
- [x] 7.2 The scenarios of the three specs that need no location, history or detail page, on the iOS Simulator and an
      Android phone; those left out are named in the proposal, those that need a running sync under Discovered.
- [x] 7.3 `/grnyte-verify-native`: light and dark, landscape, large text, VoiceOver tree and TalkBack.
- [x] 7.4 The web's map tests and typecheck pass on the moved rules. The look in a browser is listed under Discovered.
- [x] 7.5 Read the web's counterpart again and bring the list of differences in the proposal up to date.
- [x] 7.6 An issue for search suggestions, recent searches and the results page: #1462.
- [x] 7.7 What cost time goes into `apps/native/AGENTS.md`.
- [x] 7.8 The sweep over the touched paths: prettier, eslint, tests, typecheck, `lint:unused`, `lint:duplication`,
      `lint:health`.

## Discovered

- [ ] [later] #1461 The web keeps only two levels of areas per block when it holds an open area's blocks, so a top area of a crowded
      region can lose blocks under a filter there. The app passes the whole chain.
- [ ] [later] #1467 A grade range without routes locks its own slider once applied, on the web and in the app: only Reset undoes it.
- [ ] [later] #1471 Placing the names of a very large region blocks the app for over a second, now on every search and filter too.
- [ ] [you] Before merging: the web's map, filter, tag settings and area routes in a browser, 375x667 and 1280x800. The local
      database could not run, so only their tests and the typecheck ran on the moved rules.
- [ ] [you] Before merging: a first sync on a device (the map waits, then opens framed) and a pan that stays after a later sync.
- [ ] [you] `map?place=block-<id>` opened as a link, for a block, an area and a block that does not exist. Never driven.
- [ ] [you] A pinch on Android while a place is still on its way: the map must stay where the fingers left it. A pinch cannot
      be made over adb.
- [ ] [you] Turned sideways on a small phone, the climber search leaves no room for a result above the keyboard; it shows once
      the keyboard is closed. With the largest text on iOS half a result fits.
