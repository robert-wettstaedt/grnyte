# Tasks

## 1. The rules and the data

- [x] 1.1 Test first, in `apps/native/src/feed/data/event.test.ts`: a block's `geolocation` (exact, estimated, none, without a number). Then modify `feed/rows/entity.ts` and `feed/data/event.ts`.
- [x] 1.2 Test first, in `apps/native/src/feed/place/rules.test.ts`: `mapOf` (a new block with a position, without one, a new block next to an edited one, an edited block, two new ones). Then modify `rules.ts`.

## 2. What the map shares

- [x] 2.1 Move `apps/native/src/map/tilePolicy.ts` and its test to `map/tiles/policy.ts`, and create `map/tiles/setup.ts` from what `BaseMap.tsx` runs when it loads, which is modified to import it. Its tests stay green and only their import changes.
- [x] 2.2 Create `apps/native/src/map/layers/credits/CreditText.tsx` with a story from `CreditCorner.tsx`, which is modified to use it, export `EMPTY` from `map/style.ts`, and export `block` in `markers/images/images.ts` as `blockImage`. The stories of `CreditCorner` and `MarkerMap` look as before.

## 3. The small map

- [x] 3.1 Test first: create `apps/native/src/feed/place/map/pictures.test.ts` (a kept picture shows at once and is not taken again, one that failed or never came is asked for again, the 21st pushes out the oldest). Then create `pictures.ts`, `snapshot.ts` around `createImage` and `Picture.tsx`.
- [x] 3.2 Create `apps/native/src/feed/place/map/BlockMap.tsx` with `BlockMap.stories.tsx` (exact, estimated), modify `PlaceItem.tsx` and `PlaceEntry.tsx`, and add stories to `PlaceEntry.stories.tsx`: with a map, and with a map and reactions. The place in them is a city's square. The other stories look as before.
- [x] 3.3 Modify `FeedList.stories.tsx` to show one among the others, and `apps/native/AGENTS.md`: it names `feed/place/map` and `map/tiles`.

## 4. Verification

- [x] 4.1 Prettier, eslint, the native tests and typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 4.2 First pictures for iPhone and Android go to the owner before the review.
- [x] 4.3 `/grnyte-verify-native`: the stories on both platforms, portrait, landscape, a tablet's size, light and dark, German, large text and a screen reader.
  - The map adds nothing to the accessibility tree: an entry stays one link with the block's name. German changes no text on the map. Not checked: TalkBack and VoiceOver by ear.
- [x] 4.4 Recordings on both platforms of the picture arriving, dark mode switched on, and a press, with reduced motion too, against the table in the design.
- [x] 4.5 Without tiles: the ground stays, and the picture arrives with a new connection while the entry stays on the screen. Seen on Android with the app's network blocked and a story that gives a new `attempt`; iOS runs the same code and is not checked.
- [x] 4.6 The real feed on the phone: a tap on the map opens the block, and scrolling has no more late frames than before this change.
  - Seen on an iPhone simulator with real blocks: a tap opens the block, and further maps show while scrolling. On a Pixel, in a list of 30 made-up entries with a map in every third: 9 late frames of 2343 with maps, 7 of 2345 without (development build). Not checked: the real feed's late frames, whose test data has too few new blocks, and any on iOS.

## Discovered
