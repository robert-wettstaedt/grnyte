# Native topo thumbnail for rows

## Why

The rows of areas, blocks and routes in the place sheets and on the route's page (`LinkRow`, `apps/native/src/ui/kind/`) start with the icon of their kind. A small
photo tells one block or route from the next, and the icon does not. The app can draw a topo only as a page's picture (`TopoPicture`) or in
its viewer, and neither works at the size of a row.

This is the first of three pull requests: the thumbnail, then its data for those rows (#1762), then the rows that show it (#1763).

## What Changes

- A component `TopoThumbnail` (new, `apps/native/src/topo/picture/thumbnail/`): a topo as a square picture with rounded corners. The
  caller gives its size; 42 fits the rows as tall as they are today.
- With a route's line it shows that line alone, and the photo is cut out around it. Without one, as for a block, it shows the middle of
  the photo without lines.
- While the photo loads, its ground pulses as every placeholder does. When the photo cannot be loaded, what the caller hands in stands in its
  place: in a row, the icon of the kind.
- A screen reader does not hear it, because the row says what it is. A photo that is still loading does not make a page say "Loading" either.

## Checked before building by hand

| Page or library                                                                                         | What it says, and where this differs                                                                      |
| ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| [HIG, Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | A small image at the leading end of a row, followed by a brief label. No difference.                      |
| [Material 3, Lists, guidelines](https://m3.material.io/components/lists/guidelines)                     | Leading images are square or rectangular, and round only for a person. No difference.                     |
| [Material 3, Lists, specs](https://m3.material.io/components/lists/specs)                               | The leading slot takes an image. No difference.                                                           |
| `@expo/ui`                                                                                              | No image with a drawing over it on either platform.                                                       |
| `expo-image`                                                                                            | `contentPosition` moves a photo in its box, but it does not enlarge it, and the line has to move with it. |

## What moves

| Change                                       | Motion                                                                                                 |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| The photo arrives                            | It and its line fade in together over the pulsing ground, 200 ms                                       |
| The photo does not load                      | What stands in its place fades in, 200 ms                                                              |
| A photo that failed is tried again           | The ground is back at once, then as above: it happens with a new session or connection, not on a press |
| Another topo takes the place in the same row | The ground is back at once, and the new photo fades in                                                 |
| The line changes on the same topo            | At once: an editor changed it, and the row does not draw attention to that                             |

With reduced motion the fades stay, as `SWAP` in `ui/motion/useLayoutMotion.ts` does for one thing in the place of another: nothing changes its place, and dozens of pictures that pop up one by one are harder on the eye than a fade. `TopoPicture` does not fade then, and this is a deliberate difference. Only the ground stops pulsing (`Placeholder`).

## Differences from the web

- The web's route row shows the middle of the photo, which often cuts the line off.
- The holds, the bracket and the end marker are drawn as in the viewer; the web's row draws the line only.
- The strokes are 0.6 of their width in the viewer, or they would cover the rock at this size.

## Capabilities

### New Capabilities

- `topo/native-thumbnail`: a topo as the small picture at the start of a row.

### Modified Capabilities

None.

## Non-goals

- Reading a row's topo from the device, and choosing the topo of a route that is on several.
- Showing it in `LinkRow`, `LinkCard` or the search results, and the size of the icon's tile there.
- A photo for areas: they keep their icon, because one block's photo does not stand for an area.
- A block's topo strip and a sector's topos.

## Impact

`apps/native/src/topo/picture/thumbnail/` and one line of `apps/native/AGENTS.md`. No route, table, mutator, URL or message is new, and
nothing on the server changes.
