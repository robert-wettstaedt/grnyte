# Tasks

## 1. Rules, test first

- [x] 1.1 Create `packages/shared/src/geo/distance.ts` with `haversineMetres` and its tests, moved from the web app's
      `map/base/map.ts`, and point its importers in the web app at it. Check: the shared and the web map tests, the web
      typecheck, no copy left in the web app.
- [x] 1.2 Create `map/location/line/line.test.ts`, then `line.ts`: `lineOf` over the table of design decision 2. Check:
      each row but "further" fails against a rule that always shows the distance, "further" against one that never does.
- [x] 1.3 Modify `features.ts` and `features.test.ts`: a position is old 10 minutes after the system took it. Check: seen red.

## 2. The line

- [x] 2.1 Modify `useLocation`: whether the permission was ever asked, the last position with its age by design decision
      3, both kept over a pause. Move it with `press` into `map/location/read/`, for the folder limit. Check: 3.2.
- [x] 2.2 Create `map/location/read/LocationProvider.tsx` above the map and the sheet; modify the Explore screen to read
      it. Check: the dot, the cone and following work as before.
- [x] 2.3 Create `map/location/line/DistanceLine.tsx` with a story per state, and `map/place/body/PlaceDistance.tsx`,
      drawn by `PlaceBody` above the actions of a place with a position. It waits 15 seconds, then a toast. Check: 3.2.
- [x] 2.4 Modify `add-native-app`: its location requirement keeps only the Distance sort, and task 10.15 is ticked.

## 3. Check it

- [x] 3.1 A first look for iPhone and Android goes to the owner.
- [x] 3.2 `/grnyte-verify-native` on a phone and a tablet simulator: never asked, allowed, refused, allowed later in the settings,
      approximate, waiting and giving up, an old position after the background and after another tab, location
      switched off with a distance showing, another place, another tab and a closed place while locating; both themes, English
      and German, large text, the accessibility tree; the motion recorded, with reduced motion too.
- [x] 3.3 The states on the Android phone after the review, in both themes, with TalkBack and "Only this time".
- [x] 3.4 Prettier, eslint, vitest in `apps/native`, `packages/shared` and the web app's map tests, the typecheck,
      `lint:unused`, `lint:duplication` and `lint:health` over the touched paths.
