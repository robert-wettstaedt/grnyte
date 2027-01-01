# Tasks

## 1. The view decides

- [x] 1.1 `sight()` in `camera/view.ts` (the box and the zoom together), tests in `view.test.ts`: framed, not yet framed, during a move of its own, after a hand took over. Check: each test seen red.
- [x] 1.2 Create `places/seen.ts` and `seen.test.ts`: a point and an outline inside, across the edge, outside, and no box. Check: each test seen red.
- [x] 1.3 `picturesFor` and `useMarkerImages` take the box, test in `imageQueue.test.ts`: a marker in view comes before one out of view, which is not `shown` and comes before the next tier. Check: seen red.
- [x] 1.4 `changesOf`, `begin` and `useFading` take the box, test in `changes.test.ts`: places out of view are in none of the lists, an outline that reaches into view fades. Check: seen red.
- [x] 1.5 `useMarkerImages` puts the pictures in order again right before the swap. The decision is a function in `imageQueue.ts` (`readyIn`: how long until the map has read every picture in view now, or that one is missing), with a test: a map that moved after the first order gives the marker now in view, and nothing once it was sent. Check: seen red.
  - Apply note: box and zoom both come from the view at the swap, and the test has a case with a changed zoom.
  - Apply note: sent is not read. The time is kept per picture, and a test has one in view that was handed over 50 ms before, and one out of view that holds nothing up.
- [x] 1.6 `MarkerMap` and `MarkerLayers` pass it on. Check: type check.

## 2. Only the layers that change

- [x] 2.1 Create `layers/StillLayer.ts`, used by the point, name and outline layers. Check: `npm run check`, and the stories test passes.
- [x] 2.2 `fadingBands` in `layout/features.ts`, tested through the layers in `layers/layers.test.ts`. Check: seen red.
- [x] 2.3 The marker and outline layers follow it. Check: a new `layers/layers.test.ts`, with React Native and MapLibre mocked, compares the elements of two stages and finds only the layers of the fading bands changed, seen red.
- [x] 2.4 `again` on one marker layer. Check: in the same test a new `again` changes one layer, seen red.
- [x] 2.5 `hulls`, `points` and `sure` are kept as text. Check: type check, and a log on the device shows `JSON.stringify` only when the content changes: `points` and `hulls` at most twice per fade, `sure` once per set and selection.

## 3. Outlines and names

- [x] 3.1 Create `places/outlines.ts` and `outlines.test.ts`: the same object for the same blocks, another for a moved, added or removed block, another type, another `holdsAreas`, and both of two sets that take turns. `placesOf` uses it, `sameOutline` compares by reference first. Check: each test seen red.
- [x] 3.2 `layout` runs ahead while the map reads pictures. Check: measured with and without, and removed below 100 ms.

## 4. Check

- [x] 4.1 Measure the four steps at both zooms in a release build on the phone, three runs each. Check: the numbers before and after are in "Measured" and on #1898 and #1665. The goal in `design.md` holds for the JavaScript work and is missed on the screen at z11, which is reported on the issue and to the owner.
- [x] 4.2 `/grnyte-verify-native` for the map on Android and iPhone: filter, reset, search, a filter followed at once by a move, a sent search that frames its matches, opening a place during a fade, dark mode and reduced motion, with a recording of each system. Check: no speck, no blink, no marker missing.
- [x] 4.3 `apps/native/.claude/rules/map.md` gets what this change learned. Check: one or two lines, true in the code.
- [x] 4.4 Prettier, ESLint, the native tests, the type check, `lint:unused`, `lint:duplication` and `lint:health` over the touched paths. No message changes, so no i18n task, and no web page to drive.

## Measured

Release builds on the same phone and region. "Ready" is the moment the new markers are handed to the map, in
milliseconds from the press, the middle of three runs:

| step          | z11 before | z11 after | z6 before | z6 after |
| ------------- | ---------- | --------- | --------- | -------- |
| first filter  | 1517       | 1070      | 1403      | 1007     |
| reset         | 1023       | 755       | 1009      | 744      |
| second filter | 1727       | 1276      | 1490      | 1109     |
| second reset  | 1086       | 792       | 1049      | 763      |

The JavaScript work before the map gets the markers is 26 to 29 % shorter. The map then lays its tiles out, which takes
about 1.0 to 1.5 s at z11 and 0.4 to 0.5 s at z6 in both builds, and only then does the screen change. What the screen
shows, from recordings with a clock in each frame (one run per build at z11, the recording slows both), in seconds from
the press until the markers start to change:

| step          | before                            | after             |
| ------------- | --------------------------------- | ----------------- |
| first filter  | 2.72, the second half of the fade | 2.35, a full fade |
| reset         | 2.10, in one frame                | 2.31, a full fade |
| second filter | 3.50                              | 2.87              |
| second reset  | 2.63                              | 2.47              |

The goal in `design.md` is missed at z11 on the screen: 14 and 18 % sooner for the filters, 6 % for the second reset, and
the first reset 10 % later, because it now waits for the tiles where it jumped before. At z6 the fade starts (with the
tiles there) at 1386, 1158, 1585 and 1200 ms, where the build before set it off blind at 1781, 1297, 1896 and 1316 ms.
The tile layout is the largest part now and has its own issue (see "Discovered"). The save of a name (#1665) is not
measured: it takes the same path from `placesOf` on. `layout` ran ahead in both filters and took 206 to 325 ms off the
swap, so it stays; a reset needs no new pictures and never runs it ahead.

## Discovered

- [x] On Android the markers changed in a single frame instead of fading: the map lays the tiles of a new set out for up to 1.5 s, and the fade was over by then. The build before had the same fault in part (half a fade for a filter, none for a reset). The fade now waits until the map draws a tile of the new set (`fading/wait.ts`, `fading/laidOut.tsx`). Checked in recordings with a clock in each frame at z11: the filter and the reset fade over about 200 ms.
- [x] After a reset the markers were gone for up to half a second once the fade was over, seen in a recording of the development build: one tile got its layers for good later than the others, and the hand-over asked for any marker, not for all. Waiting for every tile did not hold (a zoom or a move during the fade kept old markers for seconds), so the end of a fade now changes only the data, and each tile swaps by itself (design D5).
- [ ] [later] #2018 The map's tile layout after the hand-over takes 1.0 to 1.5 s at z11 and decides when the screen changes.
- [ ] [later] #1665 The save of an area's name is not measured in a release build.
