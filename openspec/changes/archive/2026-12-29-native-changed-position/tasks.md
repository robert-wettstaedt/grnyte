# Tasks

Native paths are under `apps/native/src/`.

## 1. The rules

- [x] 1.1 Test first: create `feed/place/map/frame.test.ts`: one point lies in the middle at MapLibre's zoom 15; two on one spot do too; two beside each other and two above each other keep the free edge and touch it on their longer side; two a metre apart stop at 18; one at 0,0 and one at 47° north stay at 0 and lie where that zoom has them. Seen red, then create `feed/place/map/frame.ts` on `createView`.
- [x] 1.2 Test first in `packages/shared/src/entities/feed/event/card/line.test.ts`: an added parking spot has its coordinates as the new value; an upload (`add` with other metadata) has none. Seen red, then change `storedValue` in `line.ts`. Verify: the shared feed tests, and the web's `cases/render.test.ts`, whose snapshot of AREA-04a then says "Location set" as its text says.
- [x] 1.3 Test first in `feed/change/changed.test.ts`: a moved block, a parking spot that was added and one that was removed (events with `metadata`, as the server writes them) are listed, topos still are not. In `feed/change/values.test.ts`: the five sentences, the distance in both units, "Approximate", and what is said for one. Seen red, then change `changed.ts` and `values.ts`.
  - Apply note: `createView` starts a timer per move, so `frame.test.ts` may want fake timers.

## 2. The look

- [x] 2.1 Create `feed/place/map/StillMap.tsx` with `StillMap.stories.tsx` out of `BlockMap.tsx`, and pass the zoom through `Picture.tsx` and `snapshot.ts`. Verify: `src/stories.test.ts`, and the stories of `BlockMap` look as before, by a screenshot of each before and after.
- [x] 2.2 Export the parking marker from `map/markers/images/images.ts`. Create `feed/change/location/ChangedMap.tsx` with stories: moved, moved a little (the marks overlap), far, set, a rough guess, removed, parking. Verify on an iPhone and the phone: the marks of a story lie on two crossings whose coordinates are known.
- [x] 2.3 Change `feed/change/ChangeRow.tsx`, and add two stories to `ChangesRow.stories.tsx` (with `withMedia`): every sentence among short values, one without coordinates included, and 25 moved blocks. Verify: the sheet of each opens on both systems.
- [x] 2.4 Show the owner a first screenshot of iPhone and Android.
- [x] 2.5 Update the `src/feed/` paragraph in `apps/native/AGENTS.md`. Verify: it names `location/` and `StillMap`.

## 3. Verification

- [x] 3.1 Prettier, eslint, the shared, native and web feed tests and the native `src/stories.test.ts`, typecheck of all three, `lint:unused`, `lint:duplication`, `lint:health`. No new message: `packages/shared/messages/` is unchanged.
- [x] 3.2 `/grnyte-verify-native` on iPhone and Android: the marks against a known crossing first; both themes, both languages, landscape, tablet, foldable, smallest and largest text, no network, screen reader, and the sheet with 25 moved blocks: how long until it is open and until the pictures are there.
  - Measured with 25 moved blocks, development build: iPhone simulator about 1 s from the open sheet to the pictures; Android phone 2.4 s until the sheet is open and 3 s more until the pictures, 1.8 s and none when opened again. Nothing stuttered and no picture failed, so there is no limit.
  - No network was checked on an iPhone simulator, with a tile address that does not exist.
  - Apply note: if that asks for a limit, a slot needs an end of its own: without a network a snapshot never ends on Android.
- [x] 3.3 Look at the card of an added parking spot on the web at 375x667 and 1280x800, in the web's Storybook: its case catalogue draws AREA-04a with the real card.
- [x] 3.4 Recordings of the motion table in `design.md`, with reduced motion too.

## Discovered

- [x] [blocks-PR] The map of an added parking spot on the web drew the approach paths of the area's other spots. `locationChange` in `packages/shared/src/entities/feed/event/change/change.ts` now passes on only the paths that start at the spot. Test first in `change.test.ts`.
- [ ] [later] #1775 An exact position that is marked as a rough guess, unmoved, reads as confirmed.
