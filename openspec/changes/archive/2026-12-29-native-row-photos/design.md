# Design

## Context

All paths are in `apps/native/src/`. Everything is read from the synced tables on the device by queries that exist; nothing is written. Photos come through `MediaImage` from the
app's own image endpoint, with expo-image's disk cache.

- `ui/kind/LinkRow.tsx` draws one row: the icon on a 36 pt tile, the name, a second line, what stands at the end, an arrow. `ui/kind/LinkCard.tsx` draws several as one card.
- `topo/picture/thumbnail/TopoThumbnail.tsx` draws a topo as a square. It takes `topo`, `line`, `size` and `missing`, the node that stands in when the photo does not load.
- `RowTopo` (`topo/data/topoQuery.ts`) is `{ view, line? }`. `PlaceLink`, `RouteLink`, `Reference` and `RoutePage['block']` have it as an optional `topo`.
- `topo/picture/usePhotoLoad.ts` holds whether a photo is there. `TopoPicture`, the large topo on a route's page, also remembers in a module-level map which photos were there (`SEEN`), so that a step to the next
  route on the same photo does not fade it in again.

## Decisions

### `LinkRow` takes the topo

`LinkRow` and `CardLink` get an optional `topo?: RowTopo`. With one, the row starts with `TopoThumbnail`, whose `missing` is the icon's tile; without one, with the tile. The alternative, a node for the picture, would make each caller build the tile
and know its size. `ui/` already imports from `media/` in the same way.

The icon's tile gets the thumbnail's corner, a quarter of its size.

### The picture is larger, the row is not

The row keeps its 11 pt above and below. The picture gets a vertical margin of minus 3, so that it counts for the row's height as the 36 pt tile did. With one line of text the row stays 58 high with 8 around the picture; with two it stays 64 with 11. In large
text the text sets the height, as before. Less padding instead would make rows with two lines 58 high.

The line between two rows on iOS starts at the text: its `left` follows from the tile's size and moves with it.

### Icon and photo swap with a fade

What the row starts with is the icon, the photo, or a box while the name is loading and no topo is known. The icon is one layer, the photo and the box are another, and the one child of `LayoutAnimationConfig` is keyed by which of the two
it is, with `SWAP` as in `feed/place/map/BlockMap.tsx`. `skipEntering` and `skipExiting` keep the first drawing and a row that leaves free of a second fade.

The box shares the photo's layer because it looks like the thumbnail's ground and pulses with it: when the topo comes with the name, nothing fades, and a photo that was seen before is there at once.
The box is `Placeholder`, which stays unseen for its first 250 ms like the bar of the name beside it. An icon there would show for some frames on every opening of a route's page and then turn into the photo.

### Both pictures remember what was there

A route's page draws "Belongs to" twice in a row, once while the rest loads and once with it, and again on every step to a sibling. `TopoPicture` already keeps a photo that both routes are on without a second fade, as the change that brought the step
decided (`archive/2026-12-28-native-sibling-step/proposal.md`). The small photo beside it follows the same rule. So the memory moves from `TopoPicture` into `usePhotoLoad(path, pixels)`, for both pictures. It is kept per path and size: the large photo on the device says
nothing about the small one. The hook also answers `seen`, which `TopoPicture` needs for its own fade; the thumbnail's photo and line start visible then, and its ground still. Waiting for the load to be reported was tried: the row went grey for some 100 ms on each drawing, with the photo in the cache.

A photo that was there can be gone from the cache. Then the still ground shows with the line until it is loaded, as the large picture does it, and the icon if that fails.

### No test runner for components

What changes is drawing and wiring, with no rule a Node test could hold: the choice between photo, icon and box is seen in the stories, and that each list hands its topo on is seen in the app. `cut.test.ts` and the tests of the reads stay as they are.

## Risks / Trade-offs

- Each row draws an SVG over a photo → measured on the Android phone. Scrolling a block with 41 routes loses as many frames with photos as with icons (3.8 % and 3.6 %, debug build with JavaScript at production speed). Opening it leaves the sheet empty for 0.6 to 0.8 s, for its rows, and longer with photos:

  | Median in a release build on the Android phone | 1 route | 45 routes, no photos | 41 routes, 21 with photos |
  | ---------------------------------------------- | ------- | -------------------- | ------------------------- |
  | Database query answers after                   | 65 ms   | 65 ms                | 63 ms                     |
  | Rows built in JavaScript                       | 33 ms   | 481 ms               | 477 ms                    |
  | Longest frame after that (6 runs)              | 102 ms  | 218 ms               | 247 ms                    |

  In two recorded openings each, the sheet with photos stayed empty 0.1 to 0.3 s longer than the one without. A benchmark of the rows alone, all 41 with a photo, shows the photos' share: 410 ms to build instead of 252 ms. All rows are built before the first shows. #1786 builds only the visible ones, and #1792 makes the icons cheaper, which are most of a row without a photo.

- A photo is cached per size: a route seen only on its page (1024) has no small one (256) offline, so its row shows the icon.
- The rows of one long list all load their photo at once, since the lists are not virtualized → measured with the same block. Routes of a block share few photos.
