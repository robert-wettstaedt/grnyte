# Tasks

Paths are under `apps/native/src/map/`.

## 1. Subtract

- [x] 1.1 Replace `at` with `start` (a `MapFocus`) in `markers/MarkerMap.tsx`, its stories and the Explore tab. Verify: the
      typecheck, and Metro with `EXPO_PUBLIC_MAP_AT` starts at that place and zoom (`toShared`, one level more).

## 2. The map can pick

- [x] 2.1 Test first: `camera/aim.test.ts` (new). A tapped spot is the view's centre at once, at the zoom the reader has; the
      same tap ends following, so the next position does not move the map.
  - Apply note: `camera/view.test.ts`, the test with the `start` claim: places that arrive later leave the start alone.
- [x] 2.2 `camera/aim.ts` (new).
- [x] 2.3 `aim` in `markers/MarkerMap.tsx`: a tap picks, `onMoved` and `onMoving` as the design says. `onLayers` and
      `onSelect` optional. Verify: the Explore tab still has its layers button, and opens a place on a tap. The picking
      itself is checked in 3.3.

## 3. The picker

- [x] 3.1 `picker/Pin.tsx` (new).
- [x] 3.2 `picker/LocationPicker.tsx` (new) and `picker/LocationPicker.stories.tsx` (new): a saved location, an extent, no places,
      and a reader who walks: the first position comes a few seconds after the press on the location button, then it moves.
- [x] 3.3 Verify with those stories: the hint goes after a drag, after a tap and once a position arrives. It stays after the
      start, and after the press until the position is there.
- [x] 3.4 `apps/native/AGENTS.md`: the picker, and what a caller has to know, `locating` in `place/surface.ts` included: no
      position arrives on a path it does not name.
  - Apply note: `start` is read once, so the picker shows only once the saved location has loaded.

## 4. Check

- [x] 4.1 A first picture on iPhone and Android for the maintainer.
- [x] 4.2 iPhone and iPad: light, dark, German, landscape, largest text, the accessibility tree. The pin's tip stands on the
      saved location in each layout.
- [x] 4.3 Android: the same on a phone and at a tablet's and a foldable's size, and TalkBack. A picked spot stays below the
      pin when the size changes from folded to unfolded.
- [x] 4.4 A recording of every line of the design's table on both, with reduced motion too.
- [x] 4.5 Prettier, eslint, vitest, the typecheck, `lint:unused`, `lint:duplication`, `lint:health`.

## Discovered

- [x] `[blocks-PR]` Android: the blocks' markers appeared only after the first move of the map. Measured: they come by
      themselves, after 1 to 4 seconds in the stories and 7 to 9 with thousands of places in a development build.
