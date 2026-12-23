# Tasks

"Shared", "web" and "native" are the folders the design names. Every task that names a test writes it first and sees it
fail. Existing tests stay as they are unless a task says otherwise.

Before group 1, the names, sides, starts and times of the made-up region and the SVG of every plate are written to a
scratch folder outside the repository, from the code as it is.

Removed on the way, never kept beside the shared copy: web `findNameStart`, `isCovered`, `acrossOf`, `FOOT_GAP` and
`sidesOf`; native `lineOf`, `isGone`, `isCovered`, `shownWidth`, `acrossOf` and `FOOT_GAP`; the plate arithmetic and
shadow constants of web `svg.ts` and native `images.ts`; the `n<zoom>` properties.

## 1. Name rules

- [x] 1.1 Shared `names.ts`: `Ring`, `ringAround`, `reachOver`, `startPast` with `scale`. Test first: a start at `scale` 2
      equals that of the doubled line; `far` is that of a corner off to the side; with `grow` 2 a line just inside the
      start crosses, also to the side of a one-letter name.
- [x] 1.2 Shared `besideMarker`, `isCovered`, `nameStart`, `FOOT_GAP`. Test first: beside the marker, past the outline,
      0 once handed over, below the outline when selected and handed over, a covered outline ignored.
- [x] 1.3 Shared `sureNames`. Test first: only areas and sectors, only at their last zoom before the handover; the one with
      more routes chooses first; the selected one stays below.
- [x] 1.4 Shared `selectionBox`. Test first: a marker with a wide name; an outline that reaches past both.
- [x] 1.5 Web `styles.ts` and `layers.ts` call 1.1 to 1.4. Verify: `styles.test.ts` and `layers.test.ts` pass unchanged.
- [x] 1.6 Native `names.ts`, `selection.ts` and `features.ts` call them. Verify: `names.test.ts` and `selection.test.ts`
      pass; the scale written out in `selection.test.ts` becomes `resolutionAt`.

## 2. Plate and number

- [x] 2.1 Shared `plateOf`, `plateLayers`, `donutCount`, `blockCount`, `buildGradeDonutSvg` without its number. Test
      first: a ring replaces the outline where the theme has a shadow; no shadow layers without one; the donut without its
      number holds no `<text>`; a longer number is smaller.
- [x] 2.2 Web `svg.ts` draws them. Verify: every kind, theme and ring state renders to the same pixels as before.
- [x] 2.3 Native `images.ts` draws them, and throws for a refused parking glyph. Verify on the iOS Simulator.

## 3. Native layers

- [x] 3.1 Split `MarkerLayers.tsx` by the design, with one source of name layer ids. Verify: typecheck, both bundles export.
- [x] 3.2 Native `hangOf`. Test first: `undefined` without an outline, under a covering marker, and far from the name; at
      the whole zoom, point and rest add up to the start; at every tenth up to the next zoom the outline stays out of the
      name, on each side, for a circle and for an outline whose farthest corner is off to one side, with a long name and
      a one-letter one.
- [x] 3.3 `features.ts` and the below layer use it. Test first in `features.test.ts`, in place of the one about `n12`: a hung
      name has its own feature and marks the place's; one that does not hang has neither.
  - Apply note: the below layer starts an eighth of a level before its first zoom, where a filter still sees the zoom
    before. The first below zoom therefore covers everything under it too. Test the filter there.
  - Apply note: compare `zoom` with `<` and `>=` only and mark `h<z>` with the number 1, the forms in use today. The hung
    features leave the open place out as the others do.
  - Apply note: `hangOf` answers `undefined` where `far` lies past the start (a thin outline on both sides of the name).
- [x] 3.4 Verify on the iOS Simulator: light and dark, names that always show and names below, at rest between two whole
      zooms, a tap on a hung name, a selection, and that a place with more routes keeps its name. Then on the Android phone.

## 4. Small ones

- [x] 4.1 Glyph version from the content, and the font package declared by the native app. Verify: the script writes the
      same ranges as before; names draw on the simulator after the version changed.

## 5. Speed (#1471)

- [x] 5.1 `placeNames` without sets and strings, `placesOf` with `push`. Verify: the made-up region gives the same names,
      sides and starts as before in about a third of the time (`sureNames` and `pointFeatures`: 229 ms, then 75 ms).
- [x] 5.2 The new times stand in the pull request, which links to #1471.

## 6. Hand-back

- [x] 6.1 What cost time goes into `apps/native/AGENTS.md`.
- [x] 6.2 The sweep over the touched paths: prettier, eslint, the tests of all three packages' map folders, typecheck,
      `lint:unused`, `lint:duplication`, `lint:health`.

## Discovered

- [ ] [you] Before merging: the web's map in a browser, 375x667 and 1280x800, light and dark. The local database is down.
- [ ] [you] #1471: time a Release build on the phone. It needs a native build.
