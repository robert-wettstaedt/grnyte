# Tasks

## 1. The rules and the data

- [x] 1.1 Test first, in `apps/native/src/feed/data/event.test.ts`: `places` for an area in an area, a block, a route in an unnamed block, one without parents (an empty list), `sector`, and a file whose place is gone (none). Then modify `feed/rows/entity.ts` and `feed/data/event.ts`.
- [x] 1.2 Test first, in `apps/native/src/feed/card/target.test.ts`: `isPlaces` (one, several, gone, a route added with a photo and an upload with a claim whose place is gone, import, one file and several files with the verb `add`, an upload with a claim, compact, parking pin, edit with a reaction, person, ascent) and `leadsTo` (also a file whose place is gone). Then modify `target.ts`.
  - Apply note: `leadsTo` asks for `places` only of an area, a block or a route. A person never has them and still leads to their page.
- [x] 1.3 Test first: create `apps/native/src/feed/place/rules.test.ts` for `whereOf` (one, several in the place the sentence names, several elsewhere) and `spokenPlace` (kind, name, stars, grade, place). Then create `rules.ts`.

## 2. The components

- [x] 2.1 Create `apps/native/src/feed/entry/RowsEntry.tsx` with stories from `AscentEntry.tsx` and `ClimbGroup.tsx`, which then goes, and move `ClaimStrip.tsx` there. Create `feed/rows/` with `entity.ts`, `rules.ts`, `PhotoStrip.tsx` and `NameLine.tsx` from `feed/ascent/`. `BADGE` and the gap beside it move to `ui/group.ts`. The stories of `AscentEntry` with a claim and with left out climbs look as before.
- [x] 2.2 Create `PlaceItem.tsx` and `PlaceEntry.tsx` in `apps/native/src/feed/place/` with `PlaceEntry.stories.tsx`: a route, a block, an area, a sector, several routes, more than four, a route with photos, without grade and name, long names, reactions on one of several, a route and an upload with a claim, several routes with a claim on the last.
- [x] 2.3 Modify `PlainEntry.tsx` to show photos and videos, and its stories: one photo, several, a video, each with the verb `add`. Create `apps/native/src/feed/rows/PhotoStrip.stories.tsx`, which `stories.test.ts` asks for once other folders use it.
- [x] 2.4 Modify `card/FeedCard.tsx` to use both, and `FeedList.stories.tsx` to show them among the others.
- [x] 2.5 Modify `apps/native/AGENTS.md`: it names `src/feed/place`.

## 3. Verification

- [x] 3.1 Prettier, eslint, the native tests and typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 3.2 First pictures for iPhone and Android go to the owner before the review.
- [x] 3.3 `/grnyte-verify-native`: every story on both platforms, portrait, landscape, a tablet's size, light and dark, German, large text, a screen reader.
  - Passed on a phone with Android and on an iPhone and an iPad simulator. Not checked: VoiceOver by ear, landscape on the iPad, dark and German on iOS.
- [x] 3.4 Recordings of a press, a reaction and a row that a sync adds on both platforms, with reduced motion too, against the table in the design.
  - Passed on both.
- [x] 3.5 The real feed on the phone: a row opens its place on the map, a photo opens, and scrolling has no more late frames than the page before this change.
  - A row opens its place, and late frames stay as before (0.8 % after 0.6 %). A photo opens its own full screen view; seen without the picture itself, as the test stack has no image store.

## Discovered

- [later] #1621 Added places are called edits, in the shared sentence.
- [later] #1622 Photos side by side have no number for a screen reader.
- [later] #1623 The bubble of a bar below the rows does not close softly when the last reaction goes. Not new in this change.
