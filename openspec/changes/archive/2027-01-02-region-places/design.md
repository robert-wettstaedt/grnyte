# Design

## Context

- `PlacePicker` (`apps/native/src/picker/PlacePicker.tsx`) holds no data: a screen gives it `items` (`PickerItem`), a
  `path` (`Crumb[]`, the region first) and `settled`.
- In the PWA `MoveSheet.svelte` and `MergeSheet.svelte` read `areaMapList()` and `blockMapList()`, the map's reads of
  every region, and narrow them in memory.
- The native app reads places for the map (`AREA_MAP_SQL`, `MAP_SQL` in `usePlaces`), for the search
  (`map/explore/results/find.ts`) and for one place (`map/place/body/data/details.ts`). None fits: the map's leave out
  the uuid of what it compares and carry locations, parking and grades; the search names only one parent and matches
  descriptions; the last is for one place.
- `moveRoutes` and `mergeRoutes` carry `topoLines`, a hash of the lines they delete. The server compares it in
  `route/restructure/move.server.ts` (`knownOffBlockLines`). It is built by `offBlockLinesFingerprint`
  (`topo/editor/fingerprint.ts`) over `fingerprint` (`components/forms/seed/fingerprint.ts`), and on the device by
  `moveTopoLines` and `mergeTopoLines` (`route/model/offBlockLines.ts`).

## Options checked

1. Fingerprint: move it. Taken: browser and server must agree on it forever, so a second copy in the native app is
   ruled out.
2. Places: reuse `AREA_MAP_SQL` and `MAP_SQL` as the PWA does. Ruled out: they read every region with geolocations,
   parking and grade counts, in two answers that arrive apart.
3. Places: one narrow SQL over `areas` and `blocks` with PowerSync's `useQuery` through the app's own `useRead`. Taken.
   No recursion in SQL: the areas above a place come from the same rows in memory, as `locate` in
   `map/markers/places/places.ts` does for the map.

## Decisions

### 1. The fingerprint in shared

| Piece                                                      | From `apps/web/src/lib/`                                    | To `packages/shared/src/entities/device/` |
| ---------------------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------- |
| `fingerprint`, `orderFingerprint`, `orderChanged`          | `components/forms/seed/fingerprint.ts` (deleted)            | `fingerprint.ts` (create)                 |
| `OffBlockLine`, `offBlockLinesFingerprint`                 | `entities/guidebook/topo/editor/fingerprint.ts` (deleted)   | `offBlockLines.ts` (create)               |
| `moveTopoLines`, `mergeTopoLines`, `offBlockLinesOnDevice` | `entities/guidebook/route/model/offBlockLines.ts` (deleted) | `offBlockLines.ts`                        |

- `device/` and not `forms/` or `queue/`, which are at the limit of 7 modules. It goes from 3 to 5.
- All importers point at shared directly, no re-export. `fingerprint.test.ts` moves with its code as
  `offBlockLines.test.ts`.
- The code moves as it is. The stored hashes of queued writes stay valid, since the function is the same.

### 2. The read

`apps/native/src/picker/region/` (create), the picker folder's seventh module:

- `places.ts`: `REGION_PLACES_SQL` (one parameter, the region; `areas` and `blocks` joined by `union all`),
  `regionPlaces(rows)` which answers `RegionPlace[]`, `inLevel(places, parentId, locale)` and
  `matching(places, text, locale)`.
- `useRegionPlaces.ts`: `useRead` over that SQL with `comparing` on its columns, answering `{ failed, places, retry, settled }`. The rows
  are keyed by uuid, since an area and a block can share a number. The React Compiler keeps what
  `regionPlaces` answers while the rows stay the same.

`RegionPlace`: `id`, `uuid`, `kind` (`area`, `sector`, `block`), `type` (an area's stored type, null while it holds
nothing), `name` (shown), `storedName`, `order`, `parentId` and `above` (`Crumb[]`, outermost first, without
the region, whose id the caller has). `path` is then the region's crumb, `above` and the place itself; `crumbs` are the labels of `above`; an
area's children are `inLevel` of its id.

- A block without a name reads `Block n` (`common_block`), an area without one `common_unnamed`, by the app's own `displayName`.
- Only what shows is sorted: `inLevel` and `matching` sort their own answer, blocks of a level by `order`, then
  id, and names with the shared `sortByName`, since comparing thousands of names is slow on a phone.
- The chain above a place stops at an area it has already passed.
- `settled` is `answered` of `useRead` and that the `map` stream has synced (`useSynced`). It matters only while there are no rows:
  the picker draws rows it has either way.
- `failed` and `retry` are those of `useRead`, so that a screen can say that the read failed and offer to try again. The
  temporary page shows neither.
- `id` is the device's number, negative for a row made offline; `uuid` is the row's `id` column.

### 3. The temporary page

`PickerDemo.tsx` takes its rows from `useRegionPlaces` and the first region on the device instead of `useDemo`, which
the stories keep. It is how the read is checked on a device, and gives the code a caller until issue 1995 brings the
real one. No text is added: the page is reached from the debug page only.

### 4. Data

Reads: synced `areas` and `blocks` (`map` stream), and `regions` on the temporary page. Writes: none. Schema: none.

## Look

Nothing a person outside the debug page sees changes. Effort small, deviation none. State changes a person can see:
none added; the picker moves as it did.

## Verification

- Shared: the moved test. Web: the tests of moves, merges, block order, topo order and region settings with only
  their imports changed, and the mock in `moves.test.ts`, which then has to keep the module's other exports. Native: `places.test.ts` over a real device database (`deviceDatabase`).
- Time of the read and of `regionPlaces` over a region with 3,000 blocks in that database.
- On an iPhone simulator, the temporary page, on the throwaway stack: go down to a sector, search, see a block
  change that is renamed offline while the page is open below, and see it load, not read empty, while the
  `map` stream is left out of that stack's sync config. A wrong column name in
  the SQL for one run shows that a failed read answers `failed`. JavaScript over the same SQLite on both systems, so the Android phone is left to the screens.
