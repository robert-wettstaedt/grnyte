# Proposal

## Why

A card of the native feed has a margin outside and a padding inside, so photos and the map of a new block lose width twice. The
owner decided on 2026-12-30 (#1919, part 2 of #1899) that photos, maps and topos run to the edge of what they are in: in the feed
that is the card's edge.

## What Changes

In scope:

- The photos and videos at the top of an entry (an entry about one ascent or place, and an entry without rows) fill the card from
  edge to edge, without corners of their own and with a gap of 3 between them: one takes the whole width, two share it, three or
  more are a strip that scrolls sideways. They are about 236 high and cropped, and a wide card (tablet) gets a taller strip.
- A picture that fills the width is loaded as the larger of the two stored sizes.
- A video fills its tile without the bars of its moving preview.
- The small map of a new block fills the card's width, without corners.
- A photo that arrives or leaves while the entry shows moves by the app's motion rule (#1675), with reduced motion too.
- The rule "photos, maps and topos run to the edge of what they are in" goes into the native rules for the guidebook.

## Non-goals

- Photos in the row of an ascent (`ascents/row/opening/Thumbs.tsx`) and on the route page: parts of their own (#1921, #1922).
- Nearby blocks on the map (#1717) and still video previews on Android (#1893).
- `StillMap` and `BlockMap` in the block form and in the sheet of changes keep their look.
- What the feed reads and which entries show their photos at the top: unchanged. The code that reads the feed is not touched.
- A crop that finds faces or climbers: it would need native code. The focus stays the middle, as today.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `interface/native-feed-entries`: adds how photos, videos and the map of a new block stand in a card.

## Impact

- Native only: `apps/native/src/feed/rows/` (the strip), `apps/native/src/feed/place/PlaceItem.tsx` (the map),
  `apps/native/src/media/grid/MediaTile.tsx` (a tile that fills its place, without corners).
- No entity module, route, table, mutator or remote function changes. Nothing is client-breaking.
- The photos at the top of an entry load the 1024 derivative beside the 256 one: more data per photo in the feed.
- `apps/native/src/ui/motion/usePresence.ts` learns to keep what has gone at its place. Toasts, pills and refusals keep their order.
