# Tasks

Paths are under `apps/native/src/map/place/`.

## 1. Reproduce

- [x] 1.1 Record the fault on `develop` on an iPhone simulator, and note on #1822 what the recording shows.

## 2. Fix

- [x] 2.1 `history.test.ts`, first and seen red: `back` with the `id` of a visit below the newest drops that one alone and keeps
      `move` (the newest visit is one that was asked for, so it has one), with the newest one's `id` it does what it does without, and with an unknown `id` it changes nothing.
- [x] 2.2 `history.ts`: `back` takes the `id`. `places.tsx`, `PlaceStack.tsx` and `body/PlacePage.tsx` follow. Verify: 2.1 is green, and
      `onAccessibilityEscape` in `PlacePage.tsx` calls `back` without its event, which the type check would not notice.
      Texts: no new key.

## 3. Check it

- [x] 3.1 iPhone: two blocks open, a tap on a third one's marker, and a swipe back over the sheet that starts 0.1 s and 0.25 s
      after the tap. Recorded, also with reduced motion. Then one more swipe back. The sheet and the map show the same place each time. - Apply note: the tap comes first. Its page is not in the native stack yet when the swipe starts.
- [x] 3.2 iPhone: the same above the search results. An ordinary swipe back, a swipe that is let go halfway, and the close button.
      The card in landscape. The iPad's panel uses the same stack and is driven once if a simulator is free.
- [x] 3.3 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
