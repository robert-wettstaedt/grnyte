# Tasks

Paths are under `apps/native/src/` unless they say otherwise. A task that names a test writes it first and sees it fail.

## 1. Shared rules

- [x] 1.1 `packages/shared/src/entities/feed/event/card/cardView.ts` and `card.ts` (modify): `maxRows`. Test in `card.test.ts`: six ascents with `Infinity` give six rows, each with the bar of
      its own event, and no `bars`; without it four rows and a count of two. The comment in `card.ts` that an event past `MAX_ROWS` gets no bar says that this holds for the web.
- [x] 1.2 `card.ts` (modify): `row` on a leftover bar. Tests: a photo logged before its climb names the climb's row; an edit of a climb names it; a bar on a card without
      rows names none. Verify also: the web's tests of `src/lib/entities/feed` pass unchanged.

## 2. The app's rules

- [x] 2.1 `feed/card/view.ts` (create) with `view.test.ts`: `viewOf` gives a session of six all six rows, and a quiet edit the compact tier. `useFeed.ts` and `feed/entry/stories.fixture.ts` (modify) call it.
      Verify: the test, and `eventCard` is called nowhere else in the app's code outside of tests.
- [x] 2.2 `feed/ascent/rules.ts` (modify): `cutRows(rows, claimed)` gives the shown and the hidden climbs, the claim's first; `leftOut(rest)`; `isSingle(rows)`. Verify: `rules.test.ts`, with a claim logged
      fifth, in both languages, with and without photos.

## 3. The line

- [x] 3.1 `ascents/row/opening/ToggleRow.tsx` (modify): no hint that repeats the label. Verify: the accessibility tree.
- [x] 3.2 `feed/rows/MoreRow.tsx` (create). Verify: its story, closed and open.
- [x] 3.3 `feed/ascent/ClimbGroup.tsx`, `AscentEntry.tsx` (modify): the cut, the state and the motion. Verify: stories of a session of twelve and of a claim logged fifth.
- [x] 3.4 `feed/ascent/Climb.tsx`, `ClimbGroup.tsx`, `AscentEntry.tsx` (modify): the bars that name a row. The comment about #1614 goes. Verify: stories of a reaction behind the line and of a photo logged before its climb.

Removed first: the plain line in `ClimbGroup` with its two styles, the `more` and `files` props of `ClimbGroup`, the number and the file list that `leftOut` takes, and the second parameter of `isSingle`.
Tests written first and seen red: 1.1, 1.2, 2.1, 2.2. The components have none: stories and recordings.

## 4. Show it early

- [x] 4.1 A first picture on iPhone and Android goes to the owner before the review.

## 5. Checks

- [x] 5.1 `/grnyte-verify-native`: light and dark, English and German, largest text, reduced motion, a tablet in both directions, the accessibility tree and TalkBack:
      after opening, where the focus stands and how one gets to the new climbs, which come before the line.
- [x] 5.2 Recordings on iPhone and Android: open, close, quick taps, the session of twelve, an entry below, reduced motion. Compared with the list under "Motion".
- [x] 5.3 In the app on a throwaway stack: a session of six or more, a reaction on the fifth climb, and it stays after a restart. An opened entry after
      scrolling ten screens away and back.
- [x] 5.4 Prettier, eslint, the tests of both packages and of the web's feed, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
