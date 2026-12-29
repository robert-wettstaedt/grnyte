# Tasks

Paths without a package are in `apps/native/src/`.

## 1. Build it

- [x] 1.1 Create `loading/useBuildSteps.ts` out of the timer in `map/place/list/useBuildUp.ts`, and modify `useBuildUp.ts` to use it. Check: the story `ManyRoutes` of `PlaceList` builds up as before.
- [x] 1.2 Create `map/explore/results/shown.ts` with the last step and `rowsAt(step, height)`, and `shown.test.ts`, test first: a phone, a tablet, a phone on its side, later steps, never more than 50, and all 50 at the last step for any height.
- [x] 1.3 Modify `map/explore/results/ResultList.tsx`: it draws the rows of the step it is at, and the line with the further results once all are there. Check: the story `MoreThanShown` ends with 50 rows and the line, and `Found` looks as before. A new story `MoreThanShownTypingOn` with `pending` stays at the first rows without the line; see it fail once with the stop taken out.
- [x] 1.4 Modify `map/explore/results/SearchList.tsx` and `map/place/body/PlacePage.tsx`: a visit whose list was scrolled has all its rows at once. Checked by 2.2.
- [x] 1.5 Modify `apps/native/AGENTS.md`: a list with a small limit builds its rows in steps with `useBuildSteps`, one that can get long is a FlashList.

## 2. Check it

- [x] 2.1 `/grnyte-verify-native` on both systems, phone, tablet and foldable: results while typing, in the sheet, the card and the panel; the panel does not grow in steps; German, dark, smallest and largest text. No new text, so no i18n keys.
- [x] 2.2 Recordings on both: an answer with 50 routes, typing on, a scroll right after an answer, back from a route and from a block to results that were left at row 40, back to results that were not scrolled, and a device turned with the list at its end. With reduced motion too.
- [x] 2.3 On the Android phone, release build, the measurement of #1826 again: route results from the last letter to the new rows, five times, one answer with 50 rows after another, and the late frames while typing. Write both columns into the design and the issue.

## 3. Hand back

- [x] 3.1 Prettier, eslint, native tests and typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
