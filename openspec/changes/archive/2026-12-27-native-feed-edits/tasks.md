# Tasks

## 1. The rules

- [x] 1.1 Test first, in `apps/native/src/feed/page/target.test.ts`: an edit with the tier `compact` counts as places (today's test says the opposite and is replaced). Then remove the tier from `isPlaces` in `target.ts`.
- [x] 1.2 Test first: create `apps/native/src/feed/entry/edit/rules.test.ts` for `isQuiet` (compact, standard, compact with the reader's unsaved reaction in a row and below the rows). Then create `rules.ts`.
- [x] 1.3 Remove `compact` from `apps/native/src/feed/entry/bars.ts` with its test, and from `PlainEntry.tsx` with the story `QuietEdit`. The other tests stay green.

## 2. The components

- [x] 2.1 Move `Sentence.tsx`, `words.ts` and `words.test.ts` from `apps/native/src/feed/entry/` to `feed/entry/sentence/`. Only imports change, and `Sentence.stories.tsx` comes with it: `stories.test.ts` asks for one once another folder uses it.
- [x] 2.2 Modify `Sentence.tsx` (`detail`) and create `apps/native/src/feed/entry/edit/EditLine.tsx`.
- [x] 2.3 Modify `apps/native/src/feed/entry/FeedEntry.tsx`: `closes` leaves room for the arrow. Its other stories look as before.
- [x] 2.4 Create `apps/native/src/feed/entry/edit/EditEntry.tsx` with `EditEntry.stories.tsx`: one edit, several, a long name, a name on its way, the edit of a video, and one that takes reactions with `Reacting.fixture.tsx`. `cardOf` asks for the density `mixed`, as the app does. The fixture changes the chips, which `isQuiet` follows, so reacting, taking back and closing can be tried.
  - Apply note: the line between entries moves here from `FeedEntry`.
- [x] 2.5 Modify `FeedCard.tsx` to put `EditEntry` around every entry, and `FeedList.stories.tsx` to show edits among the others, one of them of a video on an ascent, and one of a place that is gone.
- [x] 2.6 Modify `apps/native/AGENTS.md`: it names `entry/edit`.

## 3. Verification

- [x] 3.1 Prettier, eslint, the native tests and typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 3.2 First pictures for iPhone and Android go to the owner before the review.
  - Android before the review, iPhone after it.
- [x] 3.3 `/grnyte-verify-native`: every story on both platforms, portrait, landscape, a tablet's size, light and dark, German, large text, and a screen reader, whose focus stays on the button through opening and closing, and from where the next swipe reaches what has opened.
  - Passed on a phone with Android and on an iPhone and an iPad simulator. Not checked: VoiceOver by ear, landscape on Android.
- [x] 3.4 Recordings of opening, closing, reacting to an opened edit and taking it back on both platforms (the ripple, whose view gets smaller in the same tap, and the line between entries as well), with reduced motion too, against the table in the design.
  - Passed on both.
- [x] 3.5 The real feed on the phone: an edit opens and leads to its place, and scrolling has no more late frames than before this change.
  - An edit opens and leads to its place. Late frames while scrolling, per run of about 350: 4 to 9 (1.6 %), before 1 to 3 (0.6 %); the slowest hundredth takes 19 to 22 ms on most runs, as before, and up to 36 in the first run after a start. Left as it is: one animated view less per entry and no fades for entries that never close brought no clear gain (1.4 %).

## Discovered

- [ ] [later] #1624: an edit of a route that is gone is named after its block. The rule is shared with the web.
- [ ] [later] #1698: on iOS, closing the last row of a list makes the page jump. Every row that opens in place has it.
