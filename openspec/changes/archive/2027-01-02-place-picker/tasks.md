# Tasks

Paths are under `apps/native/src/` unless they start elsewhere. Tests run with `npm run test:run -w @grnyte/native`.

## 1. Rules without a screen

- [x] 1.1 Create `picker/item.ts` (`PickerItem`, `Crumb`, `keyOf`) with `item.test.ts` written first: an area and a block with the same id get two keys, as rows and as crumbs, a sector shares the area's, the region's crumb has its own; verify the test fails before the code and passes after
- [x] 1.2 Create `picker/rows/placed.ts` with `placed.test.ts` written first: shown rows keep their place, new ones follow, a row that left keeps its place for its return, a new level or search text places anew; verify red, then green
- [x] 1.3 Create `picker/rows/cells.ts` with `cells.test.ts` written first: rows listed first under their heading, a row in both lists once, no heading without such rows, `first` and `last` per group, loading rows; verify red, then green
- [x] 1.4 Create `picker/rows/spoken.ts` with `spoken.test.ts` written first: name, kind, crumbs and the reason in one label; verify red, then green

## 2. Shared parts

- [x] 2.1 Modify `ui/search/NameSearch.tsx` and `NameSearch.android.tsx`: optional `placeholder`, `label`, `start` and `ref` (`SearchFieldRef`), defaults as today; verify with the type check, and in the app that the map filter's page of climbers still shows and uses its search on both systems
- [x] 2.2 Modify `ui/kind/LinkRow.tsx`: export its measures as `LINK_ROW` and use them itself; verify the `LinkRow` stories look as before in a before and after screenshot
- [x] 2.3 Modify `ui/motion/step/travel.ts`, `stepMotion.ts` and `useStep.ts`: an optional sideways axis, with its case in `travel.test.ts` written first, `drop` to forget a take, and `Stepped.tsx`: an `id` that may be a string; verify red, then green, and that the `Stepped` story moves as before

## 3. The row

- [x] 3.1 Create `picker/rows/PickerRow.tsx`: a row that opens, one that is picked, one with a reason, a dimmed one, one that only informs, one with crumbs, one that loads; verify in a new `PickerRow.stories.tsx`, one story per state
- [x] 3.2 i18n: reuse `moves_*`, `merges_*`, `common_*` and `areas_*` keys, add a key to both `en.json` and `de.json` only for a text none of them says; verify `npx vitest run src/i18n/message/key.test.ts` from `packages/shared` passes

## 4. The path line

- [x] 4.1 Create `picker/path/PathLine.tsx`: one scrolling line of links with the current level last, its end in view; verify in a new `PathLine.stories.tsx` with a short path, a deep one and largest text
  - Apply note: React Native has no landmark. Say "Where you are" (`moves_where`) in the last crumb's spoken label, which also marks it as the current place; never make the line itself `accessible`, which would hide its links.

## 5. The picker

- [x] 5.1 Create `picker/PlacePicker.tsx`: search that follows `query`, path line, FlashList of `cells`, order kept by `placed`, the step between levels taken in the press; verify in a new `PlacePicker.stories.tsx` the stories "level", "deep path", "neighbours first" and "search with hits", the first two with rows that open and crumbs that jump, and a level set from the story's controls after a step is there at once
- [x] 5.2 Modify `picker/PlacePicker.tsx`: three loading rows and the two notices; verify the stories "loading", "empty level" and "search without hits", and that each notice is read out
- [x] 5.3 Modify `PlacePicker.stories.tsx`: a story with 500 rows; verify on the simulator and the phone that it opens at once and scrolls to its end
- [x] 5.4 Create `picker/path/useBackUp.ts` and use it in `PlacePicker.tsx`: Android's back ends a search, then goes up a level, and is let through at the first; verify on the phone in the story "deep path", which has no navigator around it
- [x] 5.5 Create the temporary page `temp/picker/PickerDemo.tsx` with its route and its link in `app/(tabs)/profile/` (`debug.tsx`), fed by fixed rows; verify on both systems that the search field shows, that fast typing loses no letter, that opening a search result empties it, and on Android that back ends a search before it goes up

## 6. The devices

- [x] 6.1 First screenshots of the stories on iPhone and Android to the owner, with the list of differences from the PWA; verify they are posted before the review on code
- [x] 6.2 `/grnyte-verify-native` in full: four layouts, light and dark, English and German, largest text, VoiceOver and TalkBack, errors and warnings; verify with a screenshot of each layout
- [x] 6.3 A recording on iPhone and Android, with reduced motion too: the press, the step between levels in both directions, the path line's scroll, a notice, rows that arrive; verify against the table in `design.md`

## 7. Hand-over

- [x] 7.1 Modify `apps/native/AGENTS.md` ("Layout"): name `src/picker/` and what `NameSearch` is now; verify `npx prettier --check apps/native/AGENTS.md`
- [x] 7.2 Modify `.agents/skills/ux-research/findings.md`: add the research; verify the section names its sources and `npm run issues:gate -- place-picker --draft` reports no path outside `x-paths`
- [x] 7.3 Comment on issues #1995 and #2002 with what they need to know: the props, plain ids with their kind, the path and `onJump`, clearing `query` after an opened result, Android's back beside a leave guard, that `query` is passed untrimmed, and that #1995 deletes `temp/picker/` with its route and its link; verify by the two comment links in the pull request's description
- [x] 7.4 The sweep over the touched paths: `npx prettier --write`, `npx eslint`, `npm run test:run -w @grnyte/native`, the shared catalogue test of 3.2, `npm run check -w @grnyte/native`, `npm run lint:unused`, `npm run lint:duplication`, `npm run lint:health`; the web viewports do not apply, the devices of 6.2 stand in for them; verify every command exits 0

## Discovered

- [x] The rows listed first keep their place as the others do (`rows/lists.ts`, `rows/usePlaced.ts`), found by the review
- [x] `ui/search/useSearchBar.ts` holds what `NameSearch` and the map's `SearchRow` did twice, and writes the start text when the field attaches: it was lost when the field came after the first effects
- [x] Room for the system's bars at the list's end and sides, and the empty notice in the middle of what shows, also on a page shorter than the window
- [x] Driven on an iPhone simulator and the Android phone, as a component in Storybook and on the temporary page. No small iPhone, tablet or foldable: the picker has no layout of its own there, and the first screen that uses it is checked on them
- [x] [later] #2054 A screen reader hears which level opened
- [x] [later] #2055 A long placeholder is cut in Android's search field at the largest text
