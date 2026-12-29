# Design

Paths are under `apps/native/src/`. Every read is a live one of synced tables on the device. Nothing is written, no schema changes.

## 1. What exists

| Piece                                                            | Use here                                                       |
| ---------------------------------------------------------------- | -------------------------------------------------------------- |
| `useRouteRows(ids)` in `profile/routes/`                         | Turns route ids into rows. Both reads give it their ids        |
| `useRead`, `useSynced`, `isOffline`, `rowsState` in `sync/read/` | "Not there" against "not there yet", the five states of a list |
| `topoIn`, `blockTopoOf`, `RowTopo` in `topo/data/topoQuery.ts`   | A block's first photo                                          |
| `displayName` in `sync/refusal.ts`                               | "Unnamed", and a nameless block by its place in the area       |
| `comparing` in `map/rows.ts`                                     | The same rows again when a sync writes other columns           |
| `FavoriteEntityType` in the shared `favorite/schema.ts`          | The three types, as `saveFavorite` takes them                  |
| `KindName` in `ui/kind/kind.ts`                                  | Tells a sector from an area                                    |

Looked at and not used:

- `FAVOURITES_SQL` in `map/explore/match/matches.ts`: routes only, unordered, also those that are gone.
- `REFERENCES_SQL` in `route/page/foot/references.ts`: finds areas, blocks and routes by a text in their description, and names one level
  of place.
- `PLACES_SQL` in `ascents/logbook/logbook.ts` and its twin in `map/explore/results/find.ts`: the block of a route. Neither read needs it,
  so both stay.
- The shared `MAP_SQL` and `AREA_MAP_SQL`, and `PARENT` in `map/place/body/data/details.ts`: they name the areas above a block or an area
  too, but inside a whole statement or for one level. The new select follows their form.
- The web app's reads: they are bound to its own resources and collections, which the native app does not have.

No library or system part applies: this is plain code without a view. PowerSync's `useQuery` is what `useRead` wraps.

## 2. First ascents, in `profile/routes/`

A first ascensionist is a name in a region's guidebook that may be linked to an account, by `first_ascensionists.user_fk`.

- `firstAscents.ts`: `FIRST_ASCENTS_SQL`, for the account ?1. From the person's `users` row to `first_ascensionists.user_fk`, the links and
  the routes, by inner joins, each of which has an index. `group by` the route: a person may be linked to several first ascensionists of
  one route. `order by first_ascent_year desc, nid`, as on the web, where SQLite puts routes without a year last.
- The rows are `{ id, year }`. The year comes along because the list is sorted by it and #1851 proposes to show it. The comparator reads both.
- `useFirstAscents.ts`: `{ retry, routes, state }`. It waits for the stream `guidebook`, which holds all three tables.

## 3. Favorites, in a new folder `favorites/`

`profile/` holds seven modules, which is the limit, and favorites do not belong in `profile/routes/`.

- `favorites.ts`:
  - `FAVORITES_SQL`, for the account ?1: one row for each favorite, `order by created_at desc, nid desc`, with its own id (the key of
    the comparator: an area and a block may have the same number), its type, the id of its object, and the object as JSON in nested selects, `null` if it is not on the device. For a block: name, order, place, first photo. For
    an area: name, type, place. For a route only that it is there. ?2 is whether the guidebook has arrived, given back with each row as in
    `ROUTE_ROWS_SQL`: at that moment a watch still holds the older rows, which say nothing about a missing photo.
  - `favoritesOf(records)`: `{ all, areas, blocks, routes }`. `all` names each favorite as `saveFavorite` takes it (`entityType`,
    `entityId`). A row without an object is only in `all`.
  - A place is the names of up to two areas, outermost first, as the web's crumbs: for a block its area and the one above, for an area the
    two above it.
  - A block's `topo` is a `RowTopo`, `null` for a block without a photo, `undefined` while it may still come, as on a `RouteRow`.
- `useFavorites.ts`: `{ all, areas, blocks, retry, routes, state }`.
  - It waits for `region_activity` (favorites), `map` (blocks, areas) and `guidebook` (routes, topos, files). Until then an object that is
    missing may still come.
  - `all` is `undefined` until the three have arrived and were read. Before `region_activity` the number is too small, and before the other two a
    favorite cannot be removed on the device, because its object is not there (section 4). The web app waits for the favorites alone.
  - `state` is that of the three lists together, by what shows. A person whose favorites are all gone has an empty section and `all` still
    names them.

One statement instead of one for each list: the three lists and `all` then come from the same moment, so a removed favorite leaves its list
and the number together.

Routes stay ids, because a section shows six at first and `useRouteRows` reads a photo with a line for each. A block's photo is one row, so
all blocks bring theirs. Task 3.1 measures whether that holds.

Nothing imports the two hooks before #1851 and #1852, so each carries a `fallow-ignore-file unused-file` with that reason, as `useRouteRows`
does.

## 4. Offline changes

`saveFavorite` writes the favorite on the device at once, with an ISO time like the server's, so it is first in its list before it is sent.
A refused one is taken back by the sync. Neither needs code here.

`favoriteQueue.apply` does nothing for an object that is not on the device, so removing such a favorite shows only after the server's
answer. That matters for "Remove all" and is a comment on #1852. It is not changed here.

## 5. Long lists

To measure in Node on a device database with 15,000 routes, 3,000 blocks, 6,000 topos and 15,000 lines, and 20,000 favorites of other
people: both reads with 50 and 500 entries. The times go into the pull request. If 500 favorites take more than 50 ms, the statement is
looked at before the pull request opens.

## 6. Differences from the web

- All three lists of favorites come newest first, as the issue asks. The web app reads the favorites newest first too, but then shows routes by
  id, and blocks and areas by name.
- "Remove all" can be offered a little later in the first sync (section 3).
- The rest is the same: which routes are first ascents and their order, which favorites are listed, the place names, the photo of a block,
  the number for "Remove all".
