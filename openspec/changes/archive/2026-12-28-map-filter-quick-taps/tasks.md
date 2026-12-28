# Tasks

Paths are under `apps/native/src/`.

## 1. The fault, measured

- [x] 1.1 Create `map/explore/filter/draft.test.ts`: the three pages of the filter on one draft, tapped several times
      before a render, then "Apply". Tags, climbers, the other rows with the range, and a tap taken back. Verify:
      `npx vitest run src/map/explore/filter` in `apps/native`, red for the lost taps.
  - Apply note: it mounts the real pages, with Expo UI and the router mocked. It also checks that the draft whose routes
    are read never carries the grade range.

## 2. The fix

- [x] 2.1 Change `map/explore/filter/draft.tsx`: `setRest` takes a change, `latest()` replaces `latestRange()`. Change
      its callers with it: `app/map-filter/index.tsx` and `tags.tsx`, `FilterForm.tsx` and `lists/ClimberList.tsx`.
      Verify: 1.1 is green, and the typecheck.
  - Apply note: the state `rest` stays without the range. `climbers.tsx` and the two stories pass a setter on and need no
    edit.

## 3. Check

- [x] 3.1 On an iPhone simulator, with JavaScript kept busy: three quick taps on tags and on climbers all stay, and
      "Apply" right after a tap applies it. Before and after the fix.
  - Apply note: the run before the fix uses the files of the base commit.
- [x] 3.2 The same on an Android phone.
- [x] 3.3 Prettier, eslint, vitest, the typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
