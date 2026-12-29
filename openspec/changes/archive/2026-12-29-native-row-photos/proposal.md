# The rows show the topo

## Why

The rows of areas, blocks and routes in the app start with the icon of their kind. In a list of blocks or routes every row has the same one,
so it tells nothing apart. The owner wants a photo there wherever there is one, and the icon only where there is none (#1763). The picture
(`TopoThumbnail`, #1328) and its data (`RowTopo`, #1762) are there; nothing shows them yet.

## What Changes

- A block's row starts with a small square of its topo's photo, a route's with the part of the photo around its line, and the line on it.
- An area, a sector, a block without a photo, a route that is not drawn and a photo that does not load show the icon as before.
- The picture and the icon's tile are 42 points wide instead of 36. A row stays 58 points high with one line of text and 64 with two, as today. The text starts 6 points later, so a name that just fits today can wrap to a second line.
- A row whose name is still loading shows a plain box in place of the icon, since nobody knows yet whether a photo comes.
- A photo that was there a moment ago is there at once when its row is drawn again, as the photo on a route's page is.

The rows are those that `LinkRow` draws: in the sheets of areas, sectors and blocks, and "Belongs to" and "Referenced by" on a route's page.

## Guidelines

| Page                                                                                                      | What it says                                                                                                           | Here                                                                                            |
| --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| [Apple, Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | A small image at the leading end of a row, then a brief label. No size is given.                                       | As it says                                                                                      |
| [Material, Lists, guidelines](https://m3.material.io/components/lists/guidelines)                         | Images at the leading edge; square for things, round only for people; pictures and text at the same place in every row | As it says: the icon's tile is as large as the photo                                            |
| [Material, Lists, specs](https://m3.material.io/components/lists/specs)                                   | A leading image is 56 dp, a row 56 dp with one line and 72 dp with two                                                 | **Differs:** 42 dp, because the owner does not want taller rows. The rows were 58 and 64 before |

Nothing in Expo UI fits: its `List` scrolls by itself, and the sheet's own list has to be the only one (#1732). The row and the thumbnail exist and are only put together.

## Differences from the web

Compared with `BlockRow`, `RouteRow` and `AreaRow` in `apps/web/src/lib/components/display/entity/EntityRow/`.

| Web                                                                                        | App                                         |                                                                           |
| ------------------------------------------------------------------------------------------ | ------------------------------------------- | ------------------------------------------------------------------------- |
| 52 px, corners of 12                                                                       | 42 points, corners of 10.5                  | On purpose: the row's height                                              |
| A route shows the middle of the photo, with a bare line                                    | Cut out around the line, with holds and end | On purpose (#1328)                                                        |
| An area shows a donut of its grades where the counts are known                             | The icon                                    | On purpose: the app's rows have no counts, and areas are not part of this |
| A grey icon on a grey tile                                                                 | The icon in the app's color                 | On purpose, as before (#1732)                                             |
| A route can show its number instead of the photo, and fades where the filter leaves it out | Neither                                     | Open, as before: not part of this                                         |
| A second line with the description, the climber's own ascent on the grade                  | Neither                                     | Open, as before: not part of this                                         |

## What moves

| Change                                                                   | Motion                                                                                |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| The photo arrives                                                        | It fades in with its line over the pulsing ground, 200 ms (`TopoThumbnail`, as built) |
| The photo does not load                                                  | The ground fades out while the icon's tile fades in, 200 ms (as built)                |
| It loads after all, once the connection is back                          | The tile goes at once, the ground is back and the photo fades in (as built)           |
| The topo of a row arrives later than the row, in the first sync, or goes | Icon and photo fade into each other, 200 ms in and 150 ms out (`SWAP`)                |
| The name of a loading row arrives with a topo                            | The box is the thumbnail's own ground, which goes on pulsing; then as for any photo   |
| The name of a loading row arrives without one                            | Box and icon fade into each other, as above                                           |
| A photo that was there before, in a row drawn again                      | None: it is there at once                                                             |
| A row comes, goes or moves                                               | As before (`LinkCard`): the picture goes with its row                                 |
| A row is pressed                                                         | As before: the row's ground changes, the picture does not                             |
| Reduced motion                                                           | The fades stay, since nothing travels. The ground does not pulse                      |

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `topo/native-thumbnail`: which rows show it, what stands there without one, and that a photo already seen does not fade in again.

## Non-goals

- The rows' background (#1759) and photos for areas.
- The search results, which have a row of their own (`map/explore/results/ResultRow.tsx`) and no topo in their data. Whether they get one is not decided.
- The temporary list of topos (`temp/topos/`): it keeps the icon.
- Loading the photos ahead for offline use.

## Impact

Native app only: `ui/kind/`, `topo/picture/`, and the three places that hand rows their data (`PlaceBody`, `BelongsTo` with `RouteBody`, `ReferencedBy`), all in
`apps/native/src/`. No table, route, query, message or web code changes, and nothing an older build relies on.
