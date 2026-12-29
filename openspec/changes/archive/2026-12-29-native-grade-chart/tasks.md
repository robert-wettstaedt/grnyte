# Tasks

Paths are under `apps/native/src/route/`. Each rule's test runs first and is seen red.

## 1. One chart for both

- [x] 1.1 Move `votes/columns.ts` with its test (which compares whole columns), `VoteBars.tsx` and `VoteBar.tsx` to `chart/` as `columns`, `GradeBars` and `GradeBar`. Add
      `grades` to a column. Verify by test: in the V scale V3 names 6A and 6A+.
- [x] 1.2 `GradeBars` takes `full`, `words`, `onSelect` and `loading`. `GradeVotes` uses it. Verify: the stories of `GradeVotes` look as
      on `develop`, and a tap selects and clears.
- [x] 1.3 `chart/fixture.ts` with counts for `FONT_LADDER` (`forms/fields/grade/fixture.ts`), and `GradeBars.stories.tsx`: one grade, a few, a typical climber, the whole scale in Font
      and V, a gap, a selection, loading, and one inside a scroll view with buttons that change the counts and the range.

## 2. Numbers

- [x] 2.1 `chart/marks.ts`, where `badged` moves with its tests: which columns show a number and a grade, also beside a selected one. Verify by test: all while they fit, else the
      the tallest, both ends and evenly spaced ones between, the selected one always, none that it would touch.

## 3. Touch

- [x] 3.1 `chart/nearest.ts`: the column a touch means. Verify by test: a column with a count is itself, an empty one is the
      nearest with a count, the higher of two equally near, and places left and right of the chart are its ends.
- [x] 3.2 A `GestureHandlerRootView` around the `ScrollView` of `route/page/RouteScreen.tsx`, and of the scroll view story. Verify on Android on a
      route's page: a slide that drifts up chooses and the page stays, a drag up scrolls, and rows and the topo still answer a tap. On iOS the
      header of that page looks as on `develop`.
- [x] 3.3 The slide over the chart, and `onSelect` once at its end. Verify on both platforms in the scroll view story: a slide chooses,
      also when it drifts up after its start, an upward drag scrolls, a tap still works, a tap on an empty place beside the selected bar clears, and a slide the system interrupts restores the selection. On a
      page pushed onto a stack: a slide to the right chooses and the system's swipe back still works: from the edge on both, beside the chart too on the iPhone.

## 4. Motion

- [x] 4.1 The table in design, "State changes a person can see". Verify in recordings on iPhone and Android, with and without reduced motion.

## 5. Finish

- [x] 5.1 i18n: no new key. Read both texts in German and English.
- [x] 5.2 `apps/native/AGENTS.md`: name `route/chart/` in the entry of `src/route/`.
- [x] 5.3 The matrix of `/grnyte-verify-native`: iPhone and Android, light and dark, English and German, smallest and largest text, phone and
      tablet in both orientations. A foldable was not driven: a tablet turned with the chart open changes the width live. Screen readers: the tree on iOS, TalkBack on Android.
- [x] 5.4 Over the touched paths: prettier, eslint, the native tests, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
