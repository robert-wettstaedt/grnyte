# Tasks

## 1. Shared map rules

- [x] 1.1 Add `./map/*` and `#map/*` to `packages/shared/package.json`, then move the zoom constants from `apps/web/src/lib/map/base/types.ts` into `packages/shared/src/map/tiers.ts` and point every web caller at `@grnyte/shared/map/tiers`. Verify the existing map and camera tests pass and both typechecks are clean.
- [x] 1.2 Move `buildGradeDonutSvg` and `computeDonutSegments` into `packages/shared/src/map/markers/donut.ts`, with the grade colours from `#theme/colors`. Write `donut.test.ts` (segment offsets sum to the ring, ungraded share uses the ungraded colour) and see it red by breaking one offset; verify the `GradeDonut` stories render unchanged.
- [x] 1.3 Add `packages/shared/src/map/markers/hull.ts` (`paddedHull`) with `hull.test.ts`: one point gives a circle, two a capsule, an L-shaped set leaves its empty corner outside, a point added inside the blocks' convex hull leaves the ring unchanged. See each red with a deliberate break. Choose the pad in metres on the seeded test regions and give its reason in a one-line comment.
- [x] 1.4 Add `packages/shared/src/map/markers/fade.ts` with `fade.test.ts` over design decision 1's zoom table: an outline stays at full opacity from `fullFrom` on, tint and marker reach zero within a quarter zoom level after `handover`, a child's marker stays hidden until its `fullFrom`, taps pass from parent to child halfway through, previews start one tier before `fullFrom`, a crowded region's blocks preview from 13, and a sector at a region's root stays in full view from 0 to 14 with its blocks previewing from 11. See each red with a deliberate break.
  - Apply note: include rows for area and sector name labels, which stay inside the outline after handover; anchor a handed-over name at the hull's centroid (a padded convex hull always contains it; the web already uses `getInteriorPoint`, layers.svelte.ts:318), since its marker is gone and "below the marker" can fall outside a small hull.
  - Apply note: in a crowded region `at()` clamps short chains (data.svelte.ts:121,129), so one area can be both the crowded top level and a usual area; give it one row.
- [x] 1.5 Add `packages/shared/src/map/markers/look.ts`: sizes per kind, colours per theme, hull tint, halo, 44-point tap size, label priority, marker order. Verify the shared typecheck; its behaviour is tested where groups 2 and 5 use it.

## 2. Native spike (gates groups 3 to 8)

- [x] 2.1 Add `@maplibre/maplibre-react-native` (11.5 or later) and `@shopify/react-native-skia` to `prototypes/mobile-shell`, resolve `@grnyte/shared` from `../../packages/shared/src` through Metro `watchFolders`, a resolver alias and a `tsconfig` path, and add a map screen reading a JSON fixture of one seeded test region. Verify it builds and shows the OSM base on the iOS simulator.
- [x] 2.2 Rasterize `buildGradeDonutSvg` with Skia and register it as a map image keyed by its summary. Verify a sector's donut draws in a symbol layer on the iOS simulator, and `[you]` on an Android device.
  - iOS and Android pass, with the count drawn by Skia instead of the SVG `<text>`.
- [x] 2.3 Draw `paddedHull` rings as fill and line layers, one set per pair of `fullFrom` and `handover`, with opacity from an `interpolate` on zoom whose stops sit at each handover and `SWAP_ZOOMS` after it, with constant outputs from `fade`. Verify by pinching across 11 and 14 that tints fade and outlines stay.
- [x] 2.4 Put marker icons in a symbol layer above the label layer, icons allowed to overlap each other but not ignoring placement, labels ordered by layer across kinds and by `symbol-sort-key` within a layer. Verify that a label never covers a marker, that colliding labels hide by priority while every marker stays, and that a tap 15 points off a small marker's centre hits the topmost one; `[you]` repeat on Android.
  - iOS and Android pass, with the drawn icons ignoring placement and an unseen copy blocking names, so that fading markers neither blink nor block names.
- [x] 2.5 Write the results to `prototypes/mobile-shell/probe-results/` with each check's pass or failure and the device. A failure stops this change before group 3.

## 3. Web hulls and fades

- [x] 3.0 Make each swap in `fade.ts` end at its zoom instead of starting there (design decision 1), and move the prototype's zoom stops with it. Test first, seen red: at exactly 11, 13 and 14 the children are in full view, take the taps, and the parent's marker is gone; a block with room zoom 15 is a full marker at 15, and every block at 20. In `room.ts`, let a negative id (not yet uploaded) lose a tie; seen red. `fade.test.ts` changes with it.
  - Apply note: remove first, in a commit of its own with no visible change: the `change:resolution` label listener and `isBlockLayer` in `Map.svelte` (OpenLayers restyles a vector layer whenever the resolution changes; keep `camera.resolutionChanged()`), the `layerName` 'Markers' in the four layer factories (`Map.svelte` overwrites it, the reorder map never reads it), and `CROWDED_TOP_ZOOMS` in `fade.ts` (unused, equal to `AREA_ZOOMS`).
  - Apply note: tests sit at `fade`, `roomZooms` and `reveal`, with expected values from the spec, never computed the way the code does. One test, its code, then the next, here and in every task below.

- [x] 3.1 Replace `TierEntry.bounds` and `withPadding` with the hull ring from `paddedHull`, and give each entry its `fullFrom` and `handover` from `fade.ts`'s rules, in `data.svelte.ts`. Extend `data.svelte.test.ts`: an L-shaped sector's ring excludes its empty corner, a crowded region's sectors come into full view at 13, a root sector yields one entry at 0 to 14. See each red.
  - Apply note: a sector at a region's root lands in both `areaTier` and `sectorTier` today (`outer` in data.svelte.ts); it must yield one entry.
  - Apply note: this removes `withPadding`, `TierEntry.bounds` and the four tier getters, which become one list of shapes. `boundsOfCoords` then has one caller, `blockBounds`: fold it in.
  - Apply note: test through `createMapData`'s list of shapes, as `data.svelte.test.ts` does today.
- [x] 3.2 Replace `TIERS` and the four `createTierLayer` layers in `Map.svelte` with one hull layer whose style function reads the zoom and `fade`, with `updateWhileAnimating` and `updateWhileInteracting`. Add `markers/styles.test.ts` cases that at block zoom a sector hull's outline is opaque and its tint transparent, and see them red. Drive a zoom from 10 to 16 on a seeded region at 375x667 and 1280x800.
  - Apply note: cache style objects by kind, selection and opacity rounded to a tenth; a continuous opacity key grows the cache every frame.
  - Apply note: `TierLook`, `AREA_TIER_LOOK` and `SECTOR_TIER_LOOK` (layers.svelte.ts:45) give way to `look.ts`; delete them or `lint:unused` flags them.
  - Apply note: this removes `TIERS`, `tierLayers`, `createTierLayer`, `buildTierFeatures` and the per-tier sync effects in `Map.svelte`.

## 4. Web markers and labels

- [x] 4.1 Build the marker image layer: area and sector markers as a light core with the dark count inside the grade ring, area larger than sector; blocks as solid dark-slate circles with a white count drawn into the image, "?" when estimated, "0" without routes, previews faint without labels; parking as the blue rounded square with "P". Style `zIndex` follows `look.ts`'s marker order, so a sector's marker covers its blocks while they swap. Images `declutterMode: 'obstacle'`; parking shows from 14 as today on the explore map. Add `markers/styles.test.ts` cases per kind and state, seen red.
  - Apply note: `countLabel` (layers.svelte.ts) returns nothing for a block without routes; it must return "0".
  - Apply note: cache one image per count, size and theme; the donut already carries its count as SVG text.
  - Apply note: the reorder map passes `createParkingLayer(0)`; keep its parking at every zoom once the factory becomes a style builder.
  - Apply note: emit no image style at opacity 0 and give previews `declutterMode: 'none'`; an invisible obstacle (a handed-over donut) or a faint dot would still hide labels.
  - Apply note: this removes `createBlockLayer`, `createDonutMarkerStyles` with its `getInteriorPoint`, the web's own `parkingMarkerSvg` (the glyph is in `look.ts`) and the small dot for a block without routes.
  - Apply note: test the style function by what it draws for a feature, zoom and selection: drawn or not, the count, who is on top, what blocks names. Not colours or sizes; those are looked at.
- [x] 4.2 Build the label layer below the marker layer in the same `declutter` group: halo text centred below, one style, `zIndex` from `look.ts`'s priority, light and dark colours from the app theme, block names from `BLOCK_LABEL_ZOOM`, parking labelled `parking_title`. Tests have no canvas, so test the styles: declutter mode and `zIndex` per kind, the offset, no block name at 14, and a selected block's name at 14; see each red. Drive the collisions at 375x667 and 1280x800: two colliding block labels keep one label and both markers, a label over a neighbouring marker hides, a block label beats an area name.
  - Apply note: offset each label to clear its own marker, including the 1.3x selected size; an obstacle marker would otherwise hide its own label (today `offsetY` 18 against radius 12).
  - Apply note: the theme is a class on `<html>` (app.html), so restyle both layers when it changes; `primaryColor()` caches one value per session and must follow too.
- [x] 4.3 Give every tappable marker a 44-point invisible hit circle (`declutterMode: 'none'`), and choose the winner with a pure helper that takes the hits under the finger, their distances and the zoom, and applies design decision 4's order. Test the helper without a map: a tap inside an area's outline at block zoom opens nothing, a tap on a faint block dot opens its sector, a tap inside a sector's shape at sector zoom opens the sector. See each red.
  - Apply note: the pointer cursor asks the same helper as the tap and the `clickable` flag goes; today it is a hand over every shape, which would promise a tap inside an outline that takes none.
  - Apply note: the helper takes plain hits, so its tests need no OpenLayers; name and dot taps extend the same tests.

## 5. Selection

- [x] 5.1 Add `selectedAreaId` and `selectedParkingId` to `BlocksMapProps`, chosen with `selectedBlockId` by a pure helper beside `cameraTarget.ts` from the open route, and pass them from the explore layout. Test the helper for `areas/`, `blocks/` and `parking/` routes, seen red.
- [x] 5.2 Style the selected marker about 1.3 times larger with a primary-colour ring and the top `zIndex`, its label an `'obstacle'`, and a selected area's or sector's outline in the primary colour. Add tests, seen red, and drive opening a block among close neighbours and opening an area.

## 6. The other maps

- [x] 6.1 Keep `ReorderMap.svelte`'s `<button>` overlays and their keyboard and list wiring, and take their sizes and colours from `look.ts` so they read as block markers with the position as the count. Drive the reorder screen of a seeded area with mouse and keyboard at 375x667 and 1280x800.
  - Apply note: this removes the hard-coded red and the sizes in `.reorder-pin`; keep the class, it stops the auto-fit.
- [x] 6.2 Add `kind: 'block' | 'parking'` to `ChangeMapPoint` and `StaticMapPoint`, set where the feed builds them in `entities/feed/event/change/` and in `EventCard.svelte`'s new-block point; extend the change module's tests for a parking change, seen red.
- [x] 6.3 Draw `StaticMap.svelte`'s points as their kind's marker from `look.ts`, with `from`, `gone` and the estimated "?" as state styles. Drive a feed card with a new block, one with a moved block and one with a parking spot at 375x667 and 1280x800.
  - Apply note: parking is only added or removed, never moved. Its cards were checked in Storybook, since the seed has none.
- [x] 6.4 Draw the parking start in the parking path editor (`createDrawnPathLayer`, used by `StepPath.svelte`) as the parking marker. Drive the parking path step at 375x667 and 1280x800.
  - Apply note: this removes `markerStyle` in `createDrawnPathLayer`.

## 7. Plans

- [x] 7.1 Amend `openspec/changes/add-native-app/design.md` decision 3: markers follow `map/markers` and `@grnyte/shared/map`, hulls are fill and line layers with no `maxzoom`, one set per pair of `fullFrom` and `handover`, each fading by an `interpolate` with constant outputs from `fade.ts`, one drawn marker layer per group plus the unseen copy that blocks labels, and the dots, name taps and `reveal`. Verify `openspec validate add-native-app` passes.
- [x] 7.2 Update #1287's body to build `map/markers` instead of matching the old PWA, and comment on #1261 that A3.1's tier rules and donut moved here. Verify both issues show it.

## 8. Verification sweep

- [x] 8.1 Over the touched paths: `npx prettier --write`, `npx eslint`, `npx vitest run` in `packages/shared` and `--project browser` in the web app, the web typecheck and `npm run check` in shared, `npm run lint:unused`, `lint:duplication` and `lint:health`. Verify all clean.
- [x] 8.2 Drive the explore map at 375x667 and 1280x800, light and dark, on a normal and a crowded seeded region from zoom 10 to 17: hull shapes, fades, previews, label priority, labels clear of markers, a dense group's dots, selection, taps on markers, dots and names, and the tap camera beside the desktop panel and above the mobile sheet at its opening height. Measure frame time while pinching on the largest seeded region with a 4x CPU throttle and record it in the PR.
  - Apply note: 375x667 at 2x with a 4x throttle, zoom 16 to 9 and back over the largest seeded region: median 16.7 ms, 90th percentile 17.4 ms, one frame of 117 ms on the first pass. Driven by the zoom buttons, which redraw like a pinch.

## Discovered

- [x] [blocks-PR] After #1261 merged, rebase onto `develop`: hull and room use `#geo/mercator`, the donut reads `#theme/colors`, and the marker modules move to `map/markers/`. `layers.svelte.test.ts` no longer exists there; tasks 3.2 and 4.1 create it.
- [x] [blocks-PR] Shorten the handover: both generations of markers piled up halfway through. Now a quarter zoom level, parents on top (`fade.ts`, `look.ts`, design decisions 1 and 2, the spec).
- [x] [you] [blocks-PR] Decide whether block names start at 14 instead of 15: they stay at 15, since in real sectors hardly any fit even there.
- [x] [blocks-PR] Stop markers blinking at each handover on native: one drawn layer per group instead of one per phase (`probe-results/markers.md`, design decision 7).
- [x] [blocks-PR] Make parking readable: a larger "P" that grows with the selected marker and a ring that follows the square (`look.ts`, design decision 5, the spec).
- [x] [you] [blocks-PR] Decide whether tapping an area's or sector's name focuses it: yes, as in the spike (design decision 4, the spec).
- [x] [blocks-PR] Build the name tap in the web map with 4.3, for every kind: the tap order of design decision 4 in the same helper, each with a test seen red.
  - Apply note: give a marker and its label separate features; OpenLayers can report a hit on a hidden label when both share one.
- [x] [you] [blocks-PR] Decide how dense blocks draw: as dots until they have room (`room.ts`, design decision 1, the spec; measured in `probe-results/markers.md`).
- [x] [blocks-PR] Stop a covered block's count from showing through its neighbour on native: the count is part of the marker image.
- [x] [blocks-PR] Give each block its room zoom in the web map: `roomZooms` per region in `data.svelte.ts`, with a test seen red.
- [x] [blocks-PR] Draw the dots in the web map with 4.1: below the full markers, obstacles for labels, only for room zooms above 14, none on the reorder map or in feed thumbnails. Style tests seen red.
- [x] [blocks-PR] Take dot taps in the helper of 4.3: the closest centre opens. Test seen red.
- [x] [blocks-PR] Check in the web map (groups 3 and 4) that a fading marker does not hide names through `declutter`, and that the name gap counts the marker outline.
- [x] [blocks-PR] Move the web map with `reveal` on a tap (design decision 4). `camera.ts` gains the move, counted as its own framing; `Map.svelte` measures the selection and runs it; the explore layout passes the free area (sheet at its opening height, or beside the desktop panel) and withholds the focus of a claim that came from a tap, until "Show on map". Tests, each seen red: a tap on a visible marker leaves the camera still, a covered one slides at the same zoom, an outline that does not fit zooms out by whole levels, a list or link still frames, "Show on map" stays offered. Drive at 375x667 and 1280x800.

  - Apply note: never zoom out for a block or parking spot, even where the free strip is shorter than marker and name.
  - Apply note: withhold at `effectiveFocus`; `restoredFocus` is cleared only after the new route's effects ran. Test a tap after a restored view.
  - Apply note: tie the "came from a tap" mark to the claim and end it when the reader leaves the entity, since a list or going forward reuses the same claim key. It must survive the redirect of a not yet uploaded row to its uuid.
  - Apply note: the tap runs before the route's claim, so the `reveal` move takes ownership itself instead of asking `canMove`; that also covers tapping the open entity again after a pan.
  - Apply note: test the move in `camera.test.ts` with its stand-in view, and the withheld focus in `cameraTarget.test.ts` through a pure helper beside `cameraTarget.ts`, which the layout only calls.
  - Apply note: write one Playwright test first, `apps/web/e2e/map-tap.spec.ts`, and see it red: tap a block the sheet will cover, the map slides at the same zoom, close, the map stays, open another screen, go back, the map is where it was left. It covers this task and the next one; the unit tests can all pass while the map still jumps.

- [x] [blocks-PR] Closing the sheet, by its close control or by going back, leaves the map where it is: the explore layout's `popstate` branch skips the restore when the navigation comes from a detail over the map (design decision 4). When it skips, it saves the current view on the entry. Tests seen red: back from a detail keeps the camera, back from another screen restores it, and after tap, close, other screen, back the camera is the one after the slide. Drive a covered marker, tap, close, and the same with going back, at 375x667 and 1280x800.
  - Apply note: recognise a detail by an entity route inside the `(map)` group. `entityOf` matches substrings, also `areas/[id]/blocks/add`, which lies outside the map and must still restore.
  - Apply note: whether to restore, or to keep and save the view, is a pure choice from the route the reader came from and the navigation type; test it beside `cameraTarget.ts`.
- [x] [you] [blocks-PR] Decide whether going back also leaves the map where it is: yes, like the close control (design decision 4, `map/camera-ownership`).
- [x] [you] [blocks-PR] Repeat the pinch across 11 and 14 in the test app with the swaps ending at their zoom (from 3.0), on a rebuilt iOS app: no blinking, no gap. Checked on Android: good. Checked on a rebuilt iOS app frame by frame: pinching out across 11 left no markers for half a second, because a layer ended exactly at its handover; its range now reaches half a level past it, and both directions are clean.
- [x] [blocks-PR] Drop the outline of an area or sector with a single spot once its block shows, unless it is selected (the spec), and give the outline's round corners enough points to look round. Tests seen red.
- [x] [you] [blocks-PR] Run `apps/web/e2e/map-tap.spec.ts` and see it red against the commit before the tap camera. Green on the change; red on the old build, where closing the sheet threw the map back.
- [x] [blocks-PR] Make dark mode markers and outlines readable on the dark map and on a light relief alike: a light edge with a dark casing, and blocks as in light mode (`look.ts`, the spec). Dimming the relief was tried and dropped: it hid the terrain. Tests seen red.
- [x] [blocks-PR] Keep a drag smooth in a region with thousands of places: redraw the markers when a drag nears the edge of what is drawn, not on every frame, and keep their pictures as bitmaps. Measured against the build before this change: same frame times from zoom 9 to 15. Tests seen red.
- [x] [blocks-PR] Dark mode without white rings, picked from drawings on the dark map and a relief: slate blocks with a hairline, no outline around the grades, one light hull line, a soft shadow on all (`look.ts`, `svg.ts`, the spec). Light mode is unchanged. Replaces the light edge with a dark casing. Drag times unchanged. Tests seen red.
- [x] [blocks-PR] Make dragging and pinching a region with thousands of places smooth on a real phone. The measurement above ran on a computer, whose graphics chip hid it: a phone's needs up to 190 ms to draw thousands of outlines, and drew them on every frame. The hulls, paths, names and markers are now painted into one picture that is moved and stretched (`layer.ts`), a hull too small to see is a plain speck, and one under its own marker or a preview's shadow is not drawn. On a phone, 9 of 10 frames went from at most 58 ms to at most 23 ms; a redraw still costs a single longer frame of up to about 130 ms. Tests seen red.
- [x] [blocks-PR] Keep the markers in step with a zoom: the picture above stretched them until its next painting. Markers and names now get their new place at their own size on every frame (`follows` in `layer.ts`), and are styled anew only where the zoom fades something (`fadeStep`); only lines still stretch. Centre the number in a block marker and in the ring by its digits, not by its font's box. Checked on an Android phone and as an installed app in the iOS simulator. Tests seen red.
- [x] [blocks-PR] Remove the hitch in a pinch that brings in many markers: a phone reads each SVG on its own, over a hundred in one frame. They are now read many at a time, between frames, and kept as bitmaps (`sheet.ts`), a marker's SVG is written once for all steps of its fade, and stretched outlines are painted less often (`REST` in `layer.ts`). On an Android phone in a dense spot, the longest frame of a pinch went from 383 ms to 81 ms, and 9 of 10 from 45 ms to 24 ms; the version before this change has 34 ms and 18 ms, with plain circles for blocks. Tests seen red.
