# Tasks

Paths are under `apps/native/src/loading/`. "Decision 28" is `add-native-app`'s design decision 28.

Every task that names a test writes it first and sees it fail before the code exists. The app holds no loading
code to remove first. The app has no component test runner, so heights are measured on a device by a story
that prints both numbers.

## 1. Rules, in Node tests

- [x] 1.1 `metrics.ts`: `HOLD_MS`, `rowCount(known, rowHeight, screenHeight)` and `imageRatio(width, height)`.
      Test first: a known count is kept; a count over one screen is cut to the rows that fit; an unknown
      count gives three; zero gives none; a missing or zero width or height gives 4:3.
- [x] 1.2 `screen.ts`: the once-per-screen announcement. Test first: three placeholders becoming visible
      announce once; none visible announces nothing.

## 2. Components, each with stories

- [x] 2.1 `colors.ts` and `Placeholder`: the box with the hold, the pulse and the reduced-motion stop.
      Stories: a section, an avatar; light and dark follow the device.
- [x] 2.2 `LoadingText`: real text or a bar in the same line box. Stories: known, missing; the swap story
      (2.5) measures both.
- [x] 2.3 `Row`, the one tree for a loaded and a loading row, and `RowPlaceholders`: lead (none, avatar, thumbnail), one or two lines, count. Stories: each lead, a
      count over one screen.
- [x] 2.4 `LoadingImage`: reserved box, fade in, 4:3 without stored size. Stories: stored size, no size.
- [x] 2.5 `LoadingScreen`: one announcement. A section of a fixed height is a `Placeholder` with that height. Story: a screen of a header
      with a known name, an image and rows that swaps to loaded on a button and prints the height of each
      section before and after.

## 3. Verify

- [x] 3.1 The swap story reports equal heights on the iOS simulator at the default and the largest text size.
- [x] 3.2 With reduced motion on, nothing pulses: screenshots half a second apart are the same.
- [x] 3.3 On iOS the accessibility tree of the loading screen holds the known name and no placeholder.
- [x] 3.4 TalkBack on the Android phone says "Loading" once for the swap story's screen, and no placeholder
      is in the tree a screen reader walks.
- [x] 3.5 The rest of `/grnyte-verify-native`: landscape on iOS, and the Android phone in light and dark with
      equal heights. German is not switchable until the language runtime lands. A tablet was not run: the
      boxes stretch with their parent, and the first screen that uses them is checked on one.
