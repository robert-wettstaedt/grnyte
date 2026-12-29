# Tasks

Paths are under `apps/native/src/`. No `design.md`: one existing prop on four components leaves nothing to decide there.

## 1. Reproduce

- [x] 1.1 See each of the three on an iPhone simulator at the largest text size, before any edit.

## 2. Fix

- [x] 2.1 `map/layers/credits/CreditText.tsx`: always `MAX_TEXT_SCALE`, without the `grows` prop. `feed/place/map/StillMap.tsx` stops
      passing it. Verify: 3.1.
- [x] 2.2 `map/explore/results/recent/RecentList.tsx`: the limit on the title, "Clear" and the searches. Verify: 3.1.
- [x] 2.3 `route/page/FirstAscent.tsx`: the limit on the names, the word for the year and the year. Verify: 3.1.

There is no component runner, so no test can go first: 1.1 is the red state, 3.1 the green one. Texts: no new key.

## 3. Check it

- [x] 3.1 iPhone at the largest text size, English and German, light and dark: 1.1's steps again, and the map on its side with the
      results open. The still map in the feed looks as before.
- [x] 3.2 iPhone at the default size: no difference from before.
- [x] 3.3 Android phone: 3.1 and 3.2, and the settings of the phone put back.
- [x] 3.4 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
