# Tasks

Paths are under `apps/native/`. "Decision 3" is `add-native-app`'s design decision 3.

Every task that names a test writes it first and sees it fail before the code exists. Nothing is removed
first: the app holds no map code, and the prototype's own base style stays with the prototype.

## 1. Package

- [x] 1.1 Add `@maplibre/maplibre-react-native` 11 and its config plugin to `app.config.ts`, and let the app
      follow the phone's appearance (`userInterfaceStyle: 'automatic'`). Verify: `npm ls react react-native`
      lists one version of each, and `npx expo export` finishes for both platforms.

## 2. Rules, in Node tests

- [x] 2.1 `src/map/style.ts`: the base style for light and dark (decision 3). Test first: the one source is
      the OSM raster at 256 px up to zoom 19; light has no repaint; dark swaps the brightness ends, turns the
      hue back and lowers saturation; the source carries no `attribution`.
- [x] 2.2 `src/map/tilePolicy.ts`: the User-Agent for a version, the cache size, and one call that applies
      both to MapLibre's managers passed in. Test first: the User-Agent names grnyte and the version and holds
      no browser token; the header is set for every host; the cache is set to 200 MB.
- [x] 2.3 `src/map/directions.ts`: the address that opens directions to a coordinate. Test first: iOS gets an
      Apple Maps address with the destination, Android a `geo:` address with a pin at it.

## 3. The map

- [x] 3.1 `src/map/BaseMap.tsx` with its story: MapLibre's map with the style for the phone's appearance, the
      tile policy applied before the first map mounts, MapLibre's logo and info button off, and the
      OpenStreetMap credit as text on the map that opens the copyright page. It takes children, for the layers
      of later issues.
- [x] 3.2 `src/temp/map/MapScreen.tsx` and the route `src/app/map.tsx`: the map full screen with a Directions
      button to a fixed point, linked from the start screen. Deleted with the explore tab (#1272).
- [x] 3.3 Add what cost time to `AGENTS.md`.

## 4. On devices

- [x] 4.1 Through a logging proxy, a tile request carries the grnyte User-Agent on iOS and Android.
  - Apply note: seen on the iOS Simulator with the tile address pointed at a local logging server for the run:
    every request carried `grnyte/0.1.0 (+https://grnyte.rocks)` and nothing of the system's own string. The
    header has no host filter, so the real tile host gets the same. The same on an Android phone.
- [x] 4.2 A map area viewed once is drawn again after a restart with no tile request for it.
  - Apply note: on the iOS Simulator the tiles are in MapLibre's cache file after the first view and are drawn
    from it, but each is asked for again with its `ETag` and answered 304, see Discovered. The same on an
    Android phone: nine tiles, nine 304 answers.
- [x] 4.3 Light and dark on an iPhone and an Android phone; switching appearance repaints the open map; the
      credit is readable in both and opens the copyright page.
  - Apply note: seen on the iOS Simulator and an Android phone; both repaint the open map when the appearance
    changes. The credit opens the copyright page on Android, and reads as a link named "© OpenStreetMap" in both
    accessibility trees, 48 dp tall on Android. Not run: landscape, tablet, foldable, text sizes, the story in
    the on-device Storybook, and speech from VoiceOver or TalkBack.
- [x] 4.4 Directions opens Apple Maps on iOS and a map app on Android, at the destination.
  - Apply note: iOS opens Apple Maps; its first-run prompts hid the destination. Android shows the system's
    list of installed map apps for the `geo:` address; none was picked on the phone.
- [x] 4.5 The sweep over the touched paths: prettier, eslint, tests, typecheck, `lint:unused`,
      `lint:duplication`, `lint:health`.

## Discovered

- [you] The tile server sends an `Expires` in the past beside a valid `Cache-Control: max-age`, and MapLibre on
  iOS keeps the `Expires`, so a revisit sends one conditional request per tile (answered 304, no image sent
  again). Within HTTP caching and the tile policy, but not the "no request for a week" of 4.2. Decide whether
  that is enough or worth a report to MapLibre Native.
- [you] `add-native-app` decision 34 sends Android directions to a `geo:` address so any map app can answer;
  issue 1286 says Google Maps. This change follows decision 34.
- [you] The app has no language runtime yet, so the map's one line of copy (Directions) is English only; German
  is rechecked by the issue that brings it (#1301).
