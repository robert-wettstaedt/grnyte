# Tasks

Native paths are under `apps/native/src/`. Each test is seen red first.

## 1. The filter

- [x] 1.1 In `map/explore/filter/draft.test.ts`, run the sheet on the real `ExploreProvider` and add: applied or reset while the map is held up, a sheet opened again shows the new filter. Verify: red on the code before.
- [x] 1.2 Set the filter without a transition in `app/map-filter/index.tsx`, and give the map a deferred copy in `app/(tabs)/explore/index.tsx`. Verify: 1.1 is green.

## 2. The sign

- [x] 2.1 `ui/pill/pill.ts`: an offer can show without the delay. Verify: `pill.test.ts`.
- [x] 2.2 `useMatches` says whether its answer is for the filter and the search it was given, and `MarkerMap` tells which places are drawn.
- [x] 2.3 Create `map/explore/match/loadingOffer.ts` with its test: what the pill offers, from the filter, the answer and the drawn places. Use it in `app/(tabs)/explore/index.tsx`. Verify: the test covers a filter, a search, a covered map and a first start.

## 3. Check in the app

- [x] 3.1 A first look on iPhone and Android for the maintainer.
- [x] 3.2 iPhone and Android, with a region of a few thousand routes: apply and reset, each with the sheet opened again at once. Recorded, with reduced motion too: the pill comes before the wait and leaves with the new markers.
- [x] 3.3 Dark, German, largest text, landscape, a tablet, the accessibility tree and TalkBack.
- [x] 3.4 The hand-back checks of the root `AGENTS.md` over the touched paths.
