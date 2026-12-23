# Tasks

Paths are under `apps/native/src/`. A task that names a test writes it first and sees it fail.

## 1. Rules, no device

- [x] 1.1 `map/place/history.ts`. Test first: open, open the same again, back, back from the first, close, and the camera
      kept on leaving and given back once.
- [x] 1.2 `map/place/surface.ts`. Test first: the window's limits, both systems, another tab, a page of Explore, a sheet of the
      root stack, nothing open.
- [x] 1.3 What an open place covers, in `surface.ts`. Test first: each height, full as half, the panel, nothing open.
- [x] 1.4 `map/place/body/data/details.ts`. Test first against the device database: an area, a sector, a block without a location,
      parking, a place that is gone.
- [x] 1.5 `map/place/turn.ts`, whose sheet may come next. Test first: closed while it comes up, the same for a second place,
      Android, one that stands.

## 2. The surface

- [x] 2.1 `PlaceStack`, `SheetHeader` and `PlaceBody` with stories.
- [x] 2.2 The sheet's route, the panel, the card, and the map screen on them. `temp/map/`, `temp/handoffs/` and
      `/explore?place=` go. Verify: `npm run lint:unused`.
- [x] 2.3 `MarkerMap`: a camera to restore, and the view to remember. As few lines as possible: another branch edits it.
- [x] 2.4 One sheet at a time, one header for all of the map's sheets but the filter, and the tab bar's room for an open place.
- [x] 2.5 `map/markers/layout/selection.ts`: is a place on the screen, for a turned phone. Test first.
- [x] 2.6 Android: a hard fling leaves the sheet at its header (`patches/`). Verify on the phone with a new build.
- [x] 2.7 The card: the list scrolls without moving it, and a new place does not slide in beside the last one.
- [x] 2.8 Android: the tab bar and the search row leave together, without lag. Measure on the phone.

## 3. Drive on the iOS simulator

- [x] 3.1 First: does opening a place end a search in use? Do the layers and filter sheets take the place's turn and give it back, by button, swipe and a tap beside them?
- [x] 3.2 Every scenario of `navigation/map-sheet` that needs no page of its own, in both orientations.
- [x] 3.3 Another tab and a page of Explore, from code: the sheet leaves and comes back at the same height.

## 4. Drive on Android

- [x] 4.1 The same, with system back, the handle as a button, a long list scrolled to its end and back, and a tab switched from code.

## 5. Tablets (design 6)

- [x] 5.1 `surfaceOf` on `windowSize`. Its tests stay as they are.
- [x] 5.2 iPad, upright and sideways, light and dark: the panel below the tab bar and beside the search row, list and way back,
      layers, filter and credits over it, and the marked place kept out from under it.
- [x] 5.3 iPad in a narrow window and back: panel, sheet, panel, with the same place and way back.
- [x] 5.4 Android at a tablet's size, upright (bar) and sideways (rail): the same, with system back.
- [x] 5.5 Android from a phone's to an open fold's size and back, with a place open.

## 6. Verification

- [x] 6.1 `/grnyte-verify-native`: light and dark, English and German, both orientations, tablet, large text, screen readers.
- [x] 6.2 The repo's hand-back checks over the touched paths.

## 7. After the review

- [x] 7.1 A standing sheet on Android takes over new heights (patch), the map's own sheets can be swiped away again there,
      the lowest height stays below the middle one, an unnamed place or route says so. Tests first for the last two.
- [x] 7.2 "Show on map" lowers a full sheet, a header is measured again after swiping back, and no cut row under a tall one.
- [x] 7.3 On an Android phone: turn it with the layers and the filter open and drag down, swipe layers, filter and credits
      away, a name of two lines at the lowest height, a hard fling.
- [x] 7.4 Found there: turned back upright, the filter's list stayed as short as the sideways screen. The patch reports a
      sheet's new height to React.

## Discovered

- [later] #1329, #1330: the pill that steps to a sibling, in the sheet and the panel. It needs the siblings' order, which comes with the place's page.
- [later] #1496: with the system's text at double size, the German filter title gives way to its two actions on Android.
