# Tasks

Paths are under `apps/native/src/`.

## 1. The parts

- [x] 1.1 Test first (`theme/roles.test.ts`): `divider` comes from `outlineVariant`. Then the role in `theme/roles.ts` and
      `useCardColors()` in `ui/group.ts`. Verify: red, then green.
- [x] 1.2 Create `feed/card/EntryCard.tsx` and `feed/rows/RowLine.tsx`, each with a story, and the fixture that puts a story into
      a card. Verify: the stories on both systems.
- [x] 1.3 Optional `ground`, `first` and `last` in `ascents/row/opening/ToggleRow.tsx` and `OpeningRow.tsx`, with a story of a row in a card.
      Verify: the stories of a route's ascents and of a logbook look as before on both systems.

## 2. The feed

- [x] 2.1 The entries stand in the card, one edit since the props go through all of them: `AscentItem`, `PlaceItem`, `MoreRow`, `ChangesRow`
      and `ClaimStrip` lose ground, corners and margin, `RowPlace` (in `RowsEntry`) keeps only `single`, `FeedEntry` gets the `claim`
      slot and the room of a card, `RowsEntry`, `PlainEntry`, `PhotoStrip`, `EntryBars` and `EditLine` follow, `EditEntry` uses `EntryCard`
      and loses the line between entries, and `FeedCard` its `last`, with `FeedScreen` and the list's story no longer passing it. Verify: typecheck, and the stories of each kind of entry.
  - Apply note: `FeedScreen` and the story of `FeedList` pass `last` to `FeedCard` and stop in this task, or the typecheck fails.
  - Apply note: of several bars only the first that shows has the line. Test first (`feed/entry/bars/bars.test.ts`).
  - Apply note: a row without a ground keeps `overflow: 'hidden'`, or an ascent that opens draws over the row below.
- [x] 2.2 Test first (`feed/page/items.test.ts`): the items have no `last`. Then `items.ts`, `FeedList` and `FeedScreen`, the page's
      shade and placeholders in cards. Verify: red, then green, and the loading story beside a loaded one.
- [x] 2.3 The entry on `src/feed/` in `apps/native/AGENTS.md`. Verify: it names `EntryCard` and no box.

## 3. Verification

- [x] 3.1 [you] Choose the margins, A1 or A2, on both phones. The final screenshots come after it.
  - Apply note: a switch that is never committed shows both, A2 with a negative margin around the content of the card.
- [x] 3.2 Every kind of entry on iPhone and Android: light and dark, English and German, the largest text, phone and tablet in both
      orientations, and the foldable. On an Android tablet the rail beside the page in light mode. Verify: screenshots.
- [x] 3.3 The changes listed in the design, recorded on both systems, with reduced motion too. Verify: the recordings, frame by frame.
- [x] 3.4 VoiceOver's tree and TalkBack read an entry in the order it is drawn, the claim first. Verify: the trees.
- [x] 3.5 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`. Verify: all pass.
