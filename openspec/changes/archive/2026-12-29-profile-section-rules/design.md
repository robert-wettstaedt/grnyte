# Design

Native paths are under `apps/native/src/`, shared ones under `packages/shared/src/entities/logbook/ascent/`, web ones under
`apps/web/src/lib/entities/logbook/ascent/`. Every read is a live one of synced tables on the device. Nothing is written.

## 1. What exists

| Piece                                                       | Use here                                                                    |
| ----------------------------------------------------------- | --------------------------------------------------------------------------- |
| `ascentStatusByRoute` in the web's `type/status.ts`         | Moves. Also read by `model/resources.svelte.ts`                             |
| `gradeCounts` in the web's `summary/stats.ts`               | Moves, with the private `routeGrades` that `deriveStats` beside it uses too |
| `deriveProjects` in the web's `summary/projects.ts`         | Moves. `summary/accolade.ts` builds the feed card's claim on it             |
| `dayCounts` in the web's `summary/sessions.ts`              | Moves. It already takes the shared `AscentDay`                              |
| `ascentActionSchema` in the shared `schema.ts`              | Holds the four ascent types                                                 |
| `LOGBOOK_SQL`, `placesOf` in `ascents/logbook/logbook.ts`   | A route's area and block, read by nested selects                            |
| `logbookState` in the same file                             | The five states of a list, which nothing in it ties to ascents              |
| `toposIn`, `toposOf`, `RowTopo` in `topo/data/topoQuery.ts` | A block's topos with only one route's lines                                 |
| `bestTopo` in the shared `topo/best.ts`                     | The photo a route's page shows                                              |
| `useRead`, `useSynced`, `isOffline` in `sync/read/`         | "Not there" against "not there yet"                                         |
| `comparing` in `map/rows.ts`                                | The same rows again when a sync writes other columns                        |

No library or system part applies: this is plain code without a view. PowerSync's `useQuery` is what `useRead` wraps.

## 2. Shared rules

- `summary/status.ts`, `summary/grades.ts` and `summary/projects.ts`: the rules as they are, with their tests. A subfolder, because three more
  modules beside the six would pass the limit of seven per folder. `dayCounts` joins `days.ts`, whose type it takes.
- Inputs are the few fields read: `{ routeFk, type }`, plus `routeGradeFk` for the grades, plus `dateTime` for the projects. The names are
  the web row's, so the web passes its rows as they are.
- `status.ts` names the four types, derived from `ascentActionSchema`, not listed again. The web's `model/dto.ts` exports it on as `AscentType`, so none of its importers change.
- `routeGrades` is exported from `grades.ts` for `deriveStats`, which stays in the web's `summary/stats.ts`.
- `type/status.ts`, `summary/projects.ts` and `summary/sessions.ts` go from the web. No file is left behind that only exports the shared one on.
- None of these paths is a `.remote.ts` file, so no endpoint changes for an open tab.

## 3. The logbook for the rules

A native `LogbookAscent` holds its route as an object (`route.id`, `route.gradeFk`). `countedOf(days)` in `ascents/logbook/logbook.ts`
gives the flat fields, once for both sections. Renaming the fields in either app instead would touch every row and story.

`dayCounts` takes the days of `useLogbook()` as they are.

## 4. The read, in `profile/routes/`

- `routes.ts`, plain rules with Node tests:
  - `ROUTE_ROWS_SQL`: the ids as one JSON parameter drive (`json_each`), as in the shared `ROUTES_BY_ID_SQL`, so its cost follows the list and
    not the region. The block comes from the nested select that `LOGBOOK_SQL` uses, taken out as a constant, the topos from
    `toposIn('r.block_fk', 'r.nid')`. The shared statement is not used: it reads tags, first ascents and every column, and its topos have another shape.
  - `routeRowsOf(ids, records)`: a route as in `LogbookAscent['route']` plus `topo`. It goes through the ids and picks their records, so the order is the ids' and a
    row of an earlier list, which `useQuery` still holds while the next one is read, does not show. No `order by`.
  - `topo` is a `RowTopo`, `null` for a route drawn on none, `undefined` while its photo may still come. Which of the two is up to the record,
    not to what the hook knows at the moment: the statement gives back its second parameter, whether the guidebook had arrived when it ran. At the
    moment the guidebook arrives `useQuery` still holds the older rows, and with the hook's own `synced` they would be drawn on none for that
    moment. Whether the read has answered does not serve either: a new list of ids resets it, and known routes would lose their `null`.
    `OWN_NUMBERS_SQL` binds its state for a like reason.
- `useRouteRows.ts`, the hook: `{ retry, rows, state }`. Nothing imports it before #1847 to #1849, so it carries a `fallow-ignore-file unused-file`
  with that reason, as `useLogbook` did.
- `logbookState` becomes `rowsState` in `sync/read/missing.ts`, with `read` for `ascents`, and its type `RowsState`. Both hooks use it.
- `profile/` holds seven modules. `numbers.ts` and `useNumbers.ts` move into `profile/numbers/`, which makes room for `profile/routes/`.

The photo is in the same statement as the name, so a row never gets its photo in a later step once the guidebook is there. A caller passes
the ids it shows: a photo per ascent in `LOGBOOK_SQL` would slow the whole logbook for rows that are not on screen.

## 5. Long lists

To measure in Node on a device database with 15,000 routes, 3,000 blocks, 6,000 topos and 15,000 lines: the read of 6, 50 and 500 ids, and
the rules over 3,000 ascents. The times go into the pull request. Expected: some milliseconds for six rows. If 50 rows take more than 50 ms, the
statement is looked at before the pull request opens.

## 6. Differences from the web

- The order: `routesByIds` answers by id and its callers sort again. Here the caller's order is kept.
- What the rows hold is the same. A test runs `ROUTES_BY_ID_SQL` on the same data and compares the routes.
