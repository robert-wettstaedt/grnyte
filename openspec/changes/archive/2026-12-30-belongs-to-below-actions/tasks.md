# Tasks

Native paths are under `apps/native/src/`.

## 1. Build

- [x] 1.1 Move `BelongsTo` below the actions in `route/page/RouteBody.tsx`, turn the placeholder into boxes in the same order and drop its `parent`. Verify: 2.1.
- [x] 1.2 Move `BelongsTo` below the coordinates in `map/place/body/PlaceBody.tsx`, without the negative margin. Verify: 2.1.

## 2. Check on the devices

- [x] 2.1 A route with and without a topo, a sector, a block and a parking spot. Verify: a screenshot of each on an iPhone and an Android phone. An area was not opened: it shares `PlaceBody.tsx` with the sector.
- [x] 2.2 The first look at a route's page while it loads. Verify: a recording in which no visible part jumps.
- [x] 2.3 Dark, German, largest text, landscape and tablet; reading order for VoiceOver and TalkBack. Verify: a screenshot of each axis, and the accessibility tree.
- [x] 2.4 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
