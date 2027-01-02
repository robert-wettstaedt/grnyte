# Tasks

Paths are under `apps/native/src/` unless they start elsewhere.

## 1. Copy

- [x] 1.1 Add the new keys to `packages/shared/messages/en.json` and `de.json`, sorted, after a search for existing ones: the help on the path page, "Add point", the walking time ("~5 min") unless a key for minutes exists, and what a screen reader hears after a point is added, taken back and cleared. Reuse `parking_stepPlace`, `parking_stepPath`, `parking_approach`, `parking_pathHint`, `parking_undoPoint`, `form_clear`, `common_next`, `common_save`, `areas_parkingNeedsSector*` and `areas_notFound`. Verified by the catalogue's own tests in `packages/shared`

## 2. One spot page

- [x] 2.1 Move `blocks/form/location/start.ts` with its test and `page.ts` to `map/picker/`, and split `LocationMap` into `map/picker/SpotPage.tsx` (every prop of `LocationMap`, plus the area, the title, the action and the base path) and the block's thin `LocationMap`; the two importers of `MAP_PAGE`, `blocks/form/BlockSteps.tsx` and `app/blocks/[id]/location/_layout.tsx`, follow; `SpotPage` joins `ROUTE_ONLY` in `stories.test.ts`; the moved test passes and `npm run check -w @grnyte/native` passes
  - Apply note: export `framing` from the moved `start.ts`; 3.1's view of the spot and the sector's blocks uses it, not a second copy.
- [x] 2.2 `map/place/surface.ts`: `spotMap` knows `/areas/<id>/parking/edit`, its `path`, `layers` and `credits`; `surface.test.ts` gains them and `/areas/2/edit`, which must not match, seen red first
- [x] 2.3 `apps/native/.claude/rules/map.md` and `forms.md` list `src/areas/parking/**` and `src/app/areas/*/parking/**` in their `paths`; read back

## 3. The path

- [x] 3.1 `areas/parking/path.ts` with `path.test.ts`, written first and seen red: the start replaced while later points stay, a point added, a point within a metre of the last one refused, Undo that never removes the start, Clear, metres over several points, minutes at 1.25 m/s with a floor of one, the view that holds the spot and the sector's blocks, the encoded path only from two points, and the args of the write with `lat` and `long` as strings
- [x] 3.2 `MarkerMap` takes extra layers, drawn above the markers, and `LocationPicker` passes them on, with `bottom`, its help text and whether the help still shows; `map/picker/pathLayers.tsx` returns the line and the dots for a list of points. `LocationPicker.stories.tsx` gains a story with a path, seen on the simulator
  - Apply note: `bottom` is also the bottom margin the start is framed with, so the card never covers what page 2 opens on; 6.2 tries a spot south of the blocks.
- [x] 3.3 `areas/parking/PathCard.tsx` with `PathCard.stories.tsx`: the title where the bar has no room for it, the help line, the approach with Undo, "Add point", each 48 points or more, named for screen readers; stories for no path, a path, and German in large text, seen on iPhone and Android

## 4. The form

- [x] 4.1 `areas/parking/ParkingSteps.tsx` and its context: the area through `useEditable` with `canAddParking`, its state, the spot and the points, and `useServerSave` over `write('areas.addParking', …)` with `useFormCheck` for the refusal; the type check passes
- [x] 4.2 `areas/parking/PlaceStep.tsx` on `SpotPage` with "Next" and the notices for waiting, gone, no permission and not a sector, and `areas/parking/PathStep.tsx` with the picker, the layers, the card, "Clear" in the bar, the announcements and the checkmark; the three join `ROUTE_ONLY`, and the type check passes
- [x] 4.3 Routes `app/areas/[id]/parking/edit/` (`_layout`, `index`, `path` with iOS's swipe back off, `layers`, `credits`), registered in `start/AppStack.tsx` and `start/routes.ts`; `start/links.test.ts` gains the link to the form, seen red first, and `start/routes.test.ts` the link to its `path` page, which opens the first page, seen red by breaking `LATER_PAGE`
- [x] 4.4 `map/place/body/usePlaceMenu.ts` opens the form for `add-parking`, `route/page/RouteActions.tsx` leaves `add-parking` out of `notYet` as it does `move-on-map`, and `add-parking` leaves `ui/gaps.ts`; the type check passes, and both pages open in the app from a sector's menu
- [x] 4.5 Note the first native build on `areas.addParking` in `apps/web/src/lib/entities/guidebook/area/write/mutators.ts`; the comment reads as the one for `update` does

## 5. Docs

- [x] 5.1 `.agents/skills/ux-research/findings.md` gains "Drawing a path on a map" with its sources; `apps/native/AGENTS.md` names `map/picker/SpotPage` where it names `picker/`. Read back against the code

## 6. Verification

- [x] 6.1 First look for the owner: both pages on an iPhone simulator and the Android phone, with the table of differences from the PWA and the open questions, the system's back button in place of the X on page 2 among them
- [x] 6.2 On a sector of the change's own in the local dev data, removed afterwards, on an iPhone simulator and the Android phone: a parking spot with a walking path is added, shows on the sector without a reload, and is in the database with its path in the area's `geo_paths`; one without a path too. On the iPhone a drag to the right on page 2 moves the map, and with a spot south of the blocks page 2 opens with the spot clear of the card
- [x] 6.3 Each notice opens with its title and its way out: an area that is not a sector, one that is gone, and a reader without edit access
- [x] 6.4 On the Android phone, the checks #1992 left: a refused save shows its reason, no connection is said at once, leaving while the save is out gives the dialog or the toast, and a save sent before more than 3 s in another app ends as saved with one parking spot on the server
- [x] 6.5 The block form's map and "Move on the map" still start on the block's spot, pick and save, on both systems
- [x] 6.6 `/grnyte-verify-native`: phone and tablet, upright and sideways, light and dark, English and German, smallest and largest text, errors and warnings; the accessibility trees on both systems (speech not heard); a recording of the motion on both systems, and Undo with animations off on Android
- [x] 6.7 Prettier, eslint, the native vitest, the type check, `lint:unused`, `lint:duplication` and `lint:health` pass over the touched paths. The app is driven on a phone and a tablet in place of the web's 375x667 and 1280x800, which do not apply to a native screen

## Discovered

- [later] #2034: the approach paths are not drawn on the native map
- [later] #2061: the path's length and walking time exist in the PWA and in the app, and belong in the shared package
