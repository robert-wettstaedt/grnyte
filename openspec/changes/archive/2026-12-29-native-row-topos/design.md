# Design

## Context

All of it is in `apps/native/src/`. Every read is a live query over the synced tables on the device (`useRead`), none is a server read, and
nothing is written.

- `topo/data/topoQuery.ts` reads one block's topos with all their lines, as JSON (`blockToposQuery`), and `blockToposOf` turns that into
  `Topo[]`. It leaves out a topo without a file or path, a line of a deleted route or of a route of another block, and a line that
  cannot be read. The order is `order`, then the id.
- `bestTopo(views, routeId)` (`packages/shared/src/topo/best.ts`) picks the topo that stands for a route: the one whose line has the most
  points, the first of equals. The route's page takes its picture from it, through `blockToposQuery`.
- A line's points are counted after the stored path has been parsed in JavaScript, so SQL cannot pick the topo.
- `TopoThumbnail` takes `topo` (`path`, `width`, `height`) and `line` (`LineInput`), which `Topo` and `TopoLine` already fit.

## Decisions

### The topos come inside the statements that read the rows

`detailsQuery` and `REFERENCES_SQL` get the topos as one more JSON value. A second read per list would show each row with its icon first and
swap it a moment later, on every opening. Measured on a device database in Node on a Mac with 1,000 blocks, 10,000 routes and 3,000 topos,
the median of 40 runs, reading and parsing together:

| Read                                             | Before | After  |
| ------------------------------------------------ | ------ | ------ |
| An area with 150 blocks                          | 0.8 ms | 2.9 ms |
| A block with 80 routes and 240 lines on 10 topos | 0.4 ms | 4.3 ms |
| "Referenced by" with 10 blocks and 20 routes     | 9.7 ms | 15 ms  |
| The route's page                                 | 0.6 ms | 0.7 ms |

No query plan scans topos, lines or files: every step there uses an index. "Referenced by" scans the areas, blocks and routes for the
mention, as before.

### One fragment reads the topos of a block

The JSON list inside `blockToposQuery` becomes a function that takes the SQL for the block's id, `toposIn(block, route?)`, in the same file:

- `blockToposQuery` and the block's sheet use it for the whole block. Every route of the sheet then picks its topo from that one list with
  `bestTopo`, as the route's page does. So a row and the page it opens cannot show different topos.
- "Referenced by" uses it for a route's block, narrowed to the lines of that route by the second argument, because its routes are in many blocks.

`topoIn(block)`, beside it, reads only the first topo with a photo, for a block's row. A list of 150 blocks needs none of their lines.

They are subqueries, for the reason the file gives: through PowerSync's views a join would scan. Their own `routes` get an alias that no caller uses: `REFERENCES_SQL` calls its route `r` as well, and the narrowing would compare the inner route with itself.

`ROUTE_TOPO_ROUTES` (`packages/shared/src/powersync/cardTree.ts`) reads a route's topos too, but without their order, which `bestTopo` needs for equals.

### What a row gets

`RowTopo` is `{ line?: TopoLine; view: Photo }`, with `Photo` the part of `Topo` that a picture needs: `height`, `path`, `width`. `bestTopo` returns
that shape for a route already. `PlaceLink`, `RouteLink` and `Reference` get an optional `topo?: RowTopo`. It is `undefined` for an area, and for a block or a route without a
photo. A route that is drawn on no topo gets none, not the photo of its block: that photo would look as if the route were on it.

`RoutePage.block` gets the same `topo`, read by `topoIn` in `ROUTE_PAGE_SQL`. `useRoutePage` reads the block's topos as well, but in a second read that needs the block's id first, and the "Belongs to" row is drawn before that has answered.

### A line that cannot be placed stays

An old line in pixels on a photo without a stored size is passed on. `TopoThumbnail` checks that itself and shows the photo without it.

## Risks / Trade-offs

- A sheet's query now also runs again when a topo, a line or a file changes, and during a first sync those change often → the statement takes a
  few milliseconds, and `useRead` queries are throttled by PowerSync.
- The block's sheet reads all lines of the block, also those that lose → 90 kB of JSON in the case above, which take 1.9 of the 4.3 ms to parse.
- The numbers are from a Mac. The rows are measured on the Android phone in #1763, where they can be seen.
