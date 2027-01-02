---
paths:
  - 'src/map/**'
  - 'src/app/map-*/**'
  - 'src/app/(tabs)/explore/**'
  - 'src/app/blocks/*/location/**'
  - 'src/blocks/form/BlockMove.tsx'
  - 'src/blocks/form/location/**'
  - 'src/areas/parking/**'
  - 'src/app/areas/*/parking/**'
  - 'src/feed/place/map/**'
  - 'src/feed/change/location/**'
---

# Maps

Whatever asks for tiles imports the setup in `tiles/`, which holds the tile policy. Later map layers go into `BaseMap`
as children.

## MapLibre

- A layer value checked on one platform is not checked on the other: `icon-padding` stops Android as a number and iOS
  as a list (`noPadding`).
- A switch of a region layer goes through a `Layer` with the id of the style's own, which MapLibre takes over: a
  changed style loads again as a whole. Mount those afresh per loaded style: on Android a `Layer` outside a source
  stays with the old one.
- `GeoJSONSource` clones its children, so `false` or `null` among them throws. Spread a conditional layer in, and
  split a long list into functions that return arrays of `Layer`s, never into components.
- `text-radial-offset` is laid out once per whole zoom, while an outline doubles before the next: a name past its
  outline hangs from a point on it (`hangOf`). `symbol-sort-key` orders within one layer only, so hung names and the
  others share theirs (`belowFilter`).
- A raster source without `minzoom` asks for every wider tile up to zoom 0 once a tile fails.
- iOS asks again for every tile it has cached on the next start, and gets a 304: the tile server sends an `Expires` in
  the past, which MapLibre there prefers to `max-age`. The app cannot change that from JavaScript.
- After new data MapLibre draws the tiles before until the new ones are laid out, up to 1.5 s in a large region and one
  by one, and a paint change in that time is not seen. Wait with `waitFor` for the probe that the data carries
  (`markers/fading/laidOut.tsx`); `onDidFinishRenderingFrameFully` arrives too early. Never wait for every tile: let
  each tile draw a thing in one layer or the other by its data.
- MapLibre shows nothing of new data before it has read and laid out all of it. So while a change waits and fades, the map
  gets only what is in view (`inSight` in `markers/fading/stages.ts`), and the rest afterwards.
- `queryRenderedFeatures` leaves out a symbol layer whose opacity is 0, and answers for a fill layer at opacity 0.

## Camera and filter

- The map moves only through `createCamera` of the shared package, over `camera/view.ts`.
- The page of a picker has to be in `locating` (`place/surface.ts`), or no position arrives there.

## Sheets over the map

- The search of a sheet's page is in its `Stack.Screen options` from the first render: iOS leaves out one that comes
  later.

## Measuring

- Time the map without React's development mode: Android's dev menu, Settings, "JS Dev Mode" off, then
  `adb logcat -s ReactNativeJS`. With it on, clearing a search took twice as long.
- `EXPO_PUBLIC_MAP_AT=<long>,<lat>,<zoom>` on Metro starts the map there: a route cannot take a position from a link
  with commas in it.
