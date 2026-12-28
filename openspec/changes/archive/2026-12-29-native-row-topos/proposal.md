# The topo of every row

## Why

The rows of blocks and routes in the app are to start with a small photo of their topo. The picture for that exists
(`TopoThumbnail`, `apps/native/src/topo/picture/thumbnail/`, #1328). The reads behind the rows have no photo and no line yet.

This is the second of three pull requests: the thumbnail (#1328), its data (this one, #1762), the rows that show it (#1763).

## What Changes

- A block's row gets the block's first topo that has a photo: path, stored width and height.
- A route's row gets the topo its own page shows, the one whose line has the most points, and that line.
- An area's or sector's row gets nothing: one block's photo does not stand for an area.
- It arrives with the rows, in the statement that already reads them. No list reads anything per row, and none reads twice.

The rows are those that `LinkRow` draws, without the temporary list of topos (`temp/topos/`):

| List                                                      | Read                                                              |
| --------------------------------------------------------- | ----------------------------------------------------------------- |
| Blocks of an area or sector, in its sheet on the map      | `detailsQuery`, `apps/native/src/map/place/body/data/details.ts`  |
| Routes of a block, in its sheet                           | the same                                                          |
| "Referenced by" on a route's page, with blocks and routes | `REFERENCES_SQL`, `apps/native/src/route/page/foot/references.ts` |
| "Belongs to" on a route's page, its block                 | `ROUTE_PAGE_SQL`, `apps/native/src/route/data/routePage.ts`       |

"Belongs to" in a sheet always names an area, so it gets nothing.

Nobody sees a difference yet, so nothing moves and no text is new.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `topo/native-thumbnail`: which topo stands for a block and for a route.

## Non-goals

- How the rows look, and passing the topo on to them (#1763).
- The rows of the search results (`apps/native/src/map/explore/results/`): whether they get photos is not decided.
- The thumbnail itself, and anything on the server: `topos`, `topo_routes` and `files` are synced already.

## Impact

Only `apps/native`. The tables read are `topos`, `topo_routes` and `files`. No URL, table, mutator, remote function or message changes, and
loaded tabs of the web app are not concerned.
