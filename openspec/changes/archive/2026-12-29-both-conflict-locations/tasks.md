# Tasks

Native paths are under `apps/native/src/`.

## 1. The rules

- [x] 1.1 Test first in `feed/place/map/frame.test.ts`: two points in either order have the same center and zoom, and with edges of their own they keep those free. Seen red for the edges, then give `frameOf` in `frame.ts` an optional `edges`.
- [x] 1.2 Test first: create `blocks/form/location/section/both/room.test.ts`: at text scale 1 and 2, and beyond 2 as at 2, the edges leave at least 44 points of the height; the northern spot has its name above, also when it is the second; on the same height the first one has. Seen red, then create `both/room.ts`.
- [x] 1.3 Test first in `forms/conflict/conflictWords.test.ts`: `theirsOf` answers the name, and "Theirs" for the person's other device and without a name. Then take it out of `conflictWords`.
- [x] 1.4 Add `blocks_edit_bothLocations` to `packages/shared/messages/en.json` and `de.json`. Verify: `npm run generate:paraglide -w @grnyte/native` compiles it.

## 2. The look

- [x] 2.1 Give `StillMap.tsx` an optional `edges` and `height`. Verify: the stories of `BlockMap` and `ChangedMap` look as before, by a screenshot of each before and after.
- [x] 2.2 Create `both/NamedSpot.tsx`, `both/BothMap.tsx` and `both/BothMap.stories.tsx`: apart, close together, far apart, on one spot with only the rough guess different, long names. Create `feed/change/location/OldPlace.stories.tsx`, since it is now used from another folder. Verify: `src/stories.test.ts`.
  - Apply note: `LayoutAnimationConfig` around several children wraps each under the child's own key, and a key that changes with the choice then skips the exit fade. One config per fading view, with exactly one child.
- [x] 2.3 Make `LocationPicture.tsx` and `LocationPicture.android.tsx` the frame, pick the map and its label in `LocationField.tsx`, and pass `imperial` from `useReader()` in `blocks/form/BlockScreen.tsx`. Verify: typecheck.
- [x] 2.4 Stories in `LocationField.stories.tsx`, with a switch that works: a conflict, the other version without a location, and one that arrives late. Verify: `src/stories.test.ts`.
- [x] 2.5 Show the owner first screenshots of iPhone and Android.
- [x] 2.6 Update the `src/areas/form/`, `src/blocks/form/` paragraph and the one on `StillMap` in `apps/native/AGENTS.md`. Verify: they name `both/` and the edges.

## 3. Verification

- [x] 3.1 Prettier, eslint, the native tests of the touched folders and `src/stories.test.ts`, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 3.2 `/grnyte-verify-native` on iPhone and Android: both themes, both languages, portrait and landscape, tablet, foldable, smallest and largest text, no network, screen reader.
- [x] 3.3 Recordings of the motion table in `design.md`, with reduced motion too.
  - Apply note: iOS ignores `moves`; the SwiftUI section moves its rows itself.

## Discovered

- [x] On Android, the marks and names of a mounted still map were off after the display size changed. `StillMap` mounts them anew, as it did the credit.
- [ ] [later] #1787 The same for the other drawings and texts of the app.
