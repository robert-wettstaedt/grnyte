# Tasks

Paths are under `apps/native/src/` unless they start at the repo root.

## 1. The sizes

- [x] 1.1 Test first (`feed/rows/photos/sizes.test.ts`): the height on a phone, on a tablet and in a low window. One, two and
      many widths, the limits of a tile, a video without a shape, tiles stretched to fill, three 3:4 photos in a card of 361,
      where the third shows 40, and four 9:16 photos in a card of 640, where the 40 wins over the least width. Then create `sizes.ts`. Verify: red, then green.
- [x] 1.2 Test first (`media/grid/cover.test.ts`): the box of an upright and of a wide shape that covers a wide and a narrow
      tile. Then create `cover.ts`. Verify: red, then green.
  - Apply note: both files were removed again in the code review: the layout sizes the box (task 2.1), so no code
    works it out.

## 2. The tile

- [x] 2.1 `media/grid/MediaTile.tsx` takes `fill` (it fills the view around it, draws the 256 and the 1024
      over it, and a video in a box of its poster's shape that covers the tile) and `square`, each with a story. Verify: the stories on both systems, and those of `Thumbs` and `MediaGrid`
      look as before.
  - Apply note: in a tile the 1024 appears at once, without the viewer's fade.
  - Apply note: a 1024 that fails over a loaded 256 is no failed photo: neither the notice nor the label says so.

## 3. The strip

- [x] 3.1 Move `PhotoStrip.tsx` and its story to `feed/rows/photos/`, with the imports of `RowsEntry` and `PlainEntry`.
      Verify: typecheck, and `feed/rows/` holds seven modules.
- [x] 3.2 `PhotoStrip` fills the card: no padding, a gap of 3, the height and widths of `sizes.ts` from its measured width,
      square tiles, scrolling only when wider than the card. Stories for one, two, many, an upright one and a video. Verify: the
      stories on both systems, in a phone's and a tablet's width.
- [x] 3.3 Test first (`ui/motion/usePresence.test.ts`): kept at its place, a file that leaves stays where it was, one that
      joins stands where the items have it, one that comes back stops leaving, and sorted by id the order is as today. Then the
      rule as a function in `usePresence.ts`, with ids that may be strings. Verify: red, then green, and the stories of toasts
      and pills look as before.
- [x] 3.4 The tiles move: create `feed/rows/photos/StripTile.tsx`, which springs its width and opacity, `PhotoStrip` keeps
      leaving tiles with `usePresence` until they have no width, the strip's frame stays without files, and a story adds and
      removes a photo at the front, in the middle and at the end. Verify: the story recorded on both systems, with reduced
      motion too, also with a photo that leaves while the strip is scrolled to its end.
  - Apply note: a video's box is sized by the layout alone (its shape, the width its height asks for, and at least the
    tile's width), so it covers the tile at every width on the way. A timer made its picture jump, and a width measured
    per frame made the whole strip stutter (review, rounds 0 and 1).
  - Apply note: with reduced motion a leaving file is dropped at once.
  - Apply note: the tile at the edge has no gap, so there is one gap less than tiles, and the gap springs when another tile
    comes to the edge.
  - Apply note: a leaving tile takes no press and is hidden from screen readers, as in `ui/motion/Slide.tsx`.
  - Apply note: the frame's height follows the files, not the kept tiles, so the room closes while the last tile narrows. The
    frame has `overflow: 'hidden'`.

## 4. The map

- [x] 4.1 `styles.map` in `feed/place/PlaceItem.tsx` loses its side margins and corners. Verify: the story with a small map on
      both systems, and the stories of the block form's location and of the sheet of changes look as before.

## 5. Written down

- [x] 5.1 The rule "photos, maps and topos run to the edge of what they are in" in `apps/native/.claude/rules/guidebook.md`, and
      the findings with their sources in `.agents/skills/ux-research/findings.md`. Verify: both name the rule and no decision
      stands in the findings.
- [x] 5.2 A comment on #1893 says where `PhotoStrip` moved and what `fill` changed for a video's preview. Verify: the comment's link.

## 6. Verification

- [x] 6.1 First look for the owner: one, two and many photos, a video and the map, on iPhone and Android, in light and dark,
      with the list of differences from the PWA and the question about the crop's focus. Verify: the screenshots are posted.
  - Apply note: the stories' pictures are drawn, so an upright photo of a climber and an upright video are part of #2066.
- [x] 6.2 Every state on iPhone and Android: English and German, the largest text, phone and tablet in both orientations.
      Verify: screenshots, with before and after side by side for a phone.
  - Apply note: driven on an iPad and an iPhone simulator and on the Android phone. The foldable was not driven: the strip
    reads the card's width, as on the tablet.
- [x] 6.3 The changes listed in the design, recorded on both systems, with reduced motion too. Verify: the recordings, frame
      by frame.
  - Apply note: the feed scrolled away and back needs an entry with photos that load: #2066.
- 6.4 moved to #2066: a photo of the feed opens in the viewer while the phone is offline, after it showed online.
- [x] 6.5 The accessibility trees of iOS and Android hold every tile and the map's row in the order they are drawn. Verify:
      the trees.
- 6.6 moved to #2066: scrolling a feed that holds an entry of twenty photos on the Android phone is as smooth as before.
- [x] 6.7 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`. The
      PWA's widths of 375x667 and 1280x800 do not apply: nothing in `apps/web` changes. Verify: all pass.
  - Apply note: `lint:unused` reports one import in `apps/web/.storybook` that a worktree without the web app's generated
    copy cannot resolve.
