# Design

## Context

`PlaceEntry` (`apps/native/src/feed/place/`) draws an entry about places as `RowsEntry` with a `PlaceItem` per row. `PlaceItem` is one link (icon, name, where it lies, arrow) with the reactions below it.
The shared card gives a view a `geolocation` if the entry added exactly one thing and that has one (`lone` in `packages/shared/src/entities/feed/event/card/cardView.ts`).
The stored card nests a block's row of `geolocations` (`packages/shared/src/powersync/cardTree.ts`), but `toEvent` (`feed/data/event.ts`) drops it.

`BaseMap` (`apps/native/src/map/`) draws every live map with `baseStyle(dark)`. When it loads, it gives MapLibre the app's name for all requests and raises the size of the tile cache (`tilePolicy.ts`).
The tile provider requires that name, and its credit on every map. The feed is the first tab, so it can ask for tiles before `BaseMap` has loaded.

Measured with a first version on a Pixel:

| What                               | Result                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------ |
| A picture, tiles from the network  | 0.6 s                                                                    |
| A picture, tiles from the cache    | 0.2 s alone, 0.4 to 1.8 s for eight at once                              |
| Its size as text                   | 110 to 400 kB                                                            |
| Scrolling eight entries with a map | 1 late frame of 906                                                      |
| A tile server that does not exist  | The promise neither resolves nor fails (Android); the empty ground stays |

## Decisions

1. **The data.** `BlockRow` in `feed/data/event.ts` gets `geolocation`, and `placeOf` hands it on as `{ estimated, lat, long }` for a block. `FeedEntity` gets `estimated` on its `geolocation`. A position without both numbers counts as none.

2. **Which row.** `mapOf(row, view)` in `feed/place/rules.ts`: the view's `geolocation` for the row whose entity holds the same one, else nothing. The shared rule for when a view has one stays the only one. `PlaceEntry` passes it to `PlaceItem` as `at`.

3. **The picture.** `StaticMapImageManager.createImage` of `@maplibre/maplibre-react-native` with `baseStyle(dark)`, the block in the middle and zoom 15. MapLibre counts tiles of 512, so this is the web's 16.
   `output: 'base64'`: a file would land in the Documents folder on iOS, which is backed up and which nothing empties.
   `feed/place/map/snapshot.ts` makes the picture. A snapshot ends with its first tile that fails: iOS rejects the promise, and on Android MapLibre's React Native module only logs it, so the promise never settles.
   `feed/place/map/pictures.ts` therefore keeps finished pictures only, the last 20 by position, width and appearance, and `load` shows a kept one at once, before the screen is drawn, or takes a new one and says that it is `fresh`.
   `Picture.tsx` holds one picture and starts anew with other options, by its key. It asks again when `useMedia().attempt` changes, as the app's images do: when the sync connects or disconnects, and with a new token.

4. **The component.** `feed/place/map/BlockMap.tsx`: a box 120 high (the web's height), growing with large text to twice that, and the credit no further than that either, or its lines would cover the marker on a narrow phone, with `EMPTY` from `map/style.ts` as its ground, the picture, the marker and the credit on top. The width comes from `onLayout`.
   The marker is a view of its own and not part of the picture: it stands there at once and also without a network. It is the map's block marker (`markers/images/images.ts`), without a number, or with "?" for an estimated position.
   Its function `block` is exported as `blockImage`.

5. **Where it stands.** Inside the link of `PlaceItem`, above the row: from where the text starts to where the arrow and the reactions end, 12 from its top, with corners of 8 (the owner's choice after the first picture). Hidden from screen readers: the link says name and place already.

6. **What the map and the feed share.** `tilePolicy.ts` moves to `map/tiles/policy.ts`, and what `BaseMap` runs when it loads moves to `map/tiles/setup.ts`, which `snapshot.ts` imports as well. `setup.ts` exports the retry for the cache size. `snapshot.ts` waits for it before it takes a picture, because with the first
   stored tile MapLibre shrinks the cache to its own size. `BaseMap` still calls it once its map has loaded. The credit's text moves from `CreditCorner` to `CreditText` beside it. `EMPTY` is exported.

### Checked before building by hand

| Part    | System or library option              | Decision                                                                                            |
| ------- | ------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Picture | MapLibre's `StaticMapImageManager`    | Used: same style, tile cache and app name as the map                                                |
| Picture | Tiles as images, as on the web        | Rejected: a second tile cache, and iOS has no filter in React Native that makes the tiles dark      |
| Picture | A live `Map` per entry, `expo-maps`   | Rejected: a map view per entry in a scrolling list, and `expo-maps` has other maps than the map tab |
| Marker  | A symbol layer in the picture's style | Rejected: missing without a network                                                                 |
| Marker  | The map's own image from Skia         | Used                                                                                                |

### What the person can see change

| Change                                                | How it moves                                                                                                                                 |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| The picture arrives                                   | A `fresh` one fades in below the marker (`SWAP` in `useLayoutMotion.ts`). Nothing else moves, the place is as high from the start            |
| An entry scrolls back into view                       | The picture is there at once, without a fade                                                                                                 |
| Dark mode is switched on or off, or the width changes | The ground, the marker and the credit change at once, the picture of before goes and the new one fades in                                    |
| The block is moved by a sync                          | As above: the new picture fades in, the marker stays in the middle                                                                           |
| The block gets its first position, or loses it        | The map appears with the empty ground or goes at once, and the entry's end moves with the layout spring. It is rare, and nobody waits for it |
| The map is pressed                                    | It belongs to the row: iOS colors the box around it while the finger is down, Android's ripple runs over the row. The picture stays as it is |

With reduced motion the picture still fades in: it stays where it is, and a fade is no movement.

### Guideline pages

| Page                                                                              | What it says                                                                             | Here                                               |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------- |
| [Apple, Maps](https://developer.apple.com/design/human-interface-guidelines/maps) | A map is interactive as people expect; a static one only where interaction is not needed | Follows: the picture leads to the map one can move |
| [OSM tile policy](https://operations.osmfoundation.org/policies/tiles/)           | The app names itself, keeps tiles in a cache, shows the credit                           | Follows                                            |

### Differences from the web

| Web                               | App                                    |                                                                        |
| --------------------------------- | -------------------------------------- | ---------------------------------------------------------------------- |
| 200 wide                          | From the text's start to the row's end | The owner's choice, sketch and first picture                           |
| Goes away if a tile does not load | Keeps its place with the marker        | On purpose: an entry that shrinks moves what one is reading            |
| The credit is a link              | Text                                   | On purpose: a link in a link; the map tab leads to everybody's credits |

## Risks

- A tile that fails while the sync stays connected leaves the ground until the entry is drawn anew or the connection changes.
- An entry drawn anew shows the ground for two or three frames before its kept picture, because its width is not known earlier. Seen on iOS frame by frame only, and not in the list.
- Zoom 15 can show only forest. It is the web's choice, and nobody has complained; the number stands in one place.
- Twenty pictures take up to 8 MB. New blocks are rare in a feed of 50 entries.
