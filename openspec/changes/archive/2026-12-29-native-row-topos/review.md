# Plan review

Status: clean, 2026-12-28

Round 1: `0e616cb47`. Round 2: `43cc125e3`.

## Paraphrase, round 1

**What this proposes.** Block and route rows in the native app get the data for a small topo photo: a block's first topo that has a photo, and for a route the topo with that route's longest line plus the line. The topos are added as a JSON value to the two statements that already read the rows (`detailsQuery`, `REFERENCES_SQL`), and the route page's block reuses topos it has already read. Areas and undrawn routes get none. Nothing visible changes; #1763 will show the pictures.

**How the existing system works.** Rows come from live queries over synced on-device tables. `blockToposQuery` reads one block's topos and all lines as JSON, and `blockToposOf` parses them, dropping topos without a photo and unreadable or foreign lines. `bestTopo` then picks, in JavaScript, the topo whose line for a route has the most points; the route page uses it. `TopoThumbnail` already draws a photo with an optional line, but the row reads supply neither.

## Paraphrase, round 2

**What this proposes.** Rows of blocks and routes in the native app get the data for a small topo photo: a block gets its first topo with a photo, a route gets the topo whose line for it has the most points, plus that line. The topos come as an extra JSON value inside the statements that already read the rows (`detailsQuery`, `REFERENCES_SQL`, and now `ROUTE_PAGE_SQL` for the block in "Belongs to"), built from two shared SQL fragments in `topoQuery.ts`, `toposIn(block, route?)` and `topoIn(block)`. Areas, sectors, undrawn routes and blocks without a photo get nothing. No pixel changes here; #1763 passes the topo to the rows and draws it.

**How the existing system works.** Lists are live queries over synced tables on the device. `blockToposQuery` reads one block's topos with all lines as JSON and `blockToposOf` parses them, leaving out topos without a photo and lines that are unreadable, of deleted routes or of routes of another block. `bestTopo` picks a route's topo in JavaScript, because points can only be counted after parsing; the route's page uses it, through a second read that needs the block's id and so answers after the "Belongs to" row is drawn. `TopoThumbnail` already draws a topo with an optional line, but the row reads give it neither.

## Claims

Checked at `0e616cb47`: all hold (`blockToposQuery`, `blockToposOf`, `bestTopo`, `TopoThumbnail`, `detailsQuery`, `REFERENCES_SQL`, the synced tables and their indexes), except that `useRoutePage` has the topos when its block's row is drawn (#P1), and that the listed rows are all of `LinkRow` (#P2).

## Findings

| #   | raised by         | file          | severity   | claim                                                                                   | status | reason                                         |
| --- | ----------------- | ------------- | ---------- | --------------------------------------------------------------------------------------- | ------ | ---------------------------------------------- |
| #P1 | grounding         | `proposal.md` | blocker    | "Belongs to" is drawn before `useRoutePage` has read the topos                          | fixed  | Read in `ROUTE_PAGE_SQL` with the block's name |
| #P2 | reader, grounding | `proposal.md` | blocker    | `LinkRow` also draws the temporary list of topos                                        | fixed  | Named as left out                              |
| #P3 | reader            | `spec.md`     | major      | The requirement covers the search rows too, which are undecided                         | fixed  | The rows are named                             |
| #P4 | reader, grounding | `design.md`   | apply-note | The inner alias `r` shadows the caller's, so the narrowing is lost and no test shows it | fixed  | Own alias, and task 2.3 checks the raw row     |
| #P5 | reader, grounding | `tasks.md`    | apply-note | 2.4 has no check, `blockTopo` no shape                                                  | fixed  | `block.topo` is a `RowTopo` with a test        |
| #P6 | reader            | `design.md`   | nit        | `ROUTE_TOPO_ROUTES` is not mentioned                                                    | fixed  | Added                                          |
