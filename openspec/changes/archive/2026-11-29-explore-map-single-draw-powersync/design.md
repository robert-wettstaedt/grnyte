# Design

## Context

Reads here are PowerSync local SQLite reads (the PowerSync build); no Zero query, mutator or remote function is
touched, and there is no schema change: `blocks.grade_counts` is already synced in the `map` stream
(`deployment/powersync/sync-config.yaml:45`, mapped to `gradeCounts` at `src/lib/powersync/schema.ts:339`) and
populated (1,774 of 1,778 live blocks in the dev regions).

Each stage the reader sees has its own cause, traced by hooking `VectorSource.addFeatures` and the PowerSync
`watch()` listeners on the dev build (`/feed` then `/explore`, first run's timeline, ms after the click):

| t       | event                                                                                   |
| ------- | --------------------------------------------------------------------------------------- |
| 35      | four watches start: `ANY_AREA_SQL`, `MAP_SQL` (blocks), `AREA_MAP_SQL`, `ROUTE_MAP_SQL` |
| 150     | blocks answer (1,780 rows)                                                              |
| 168-185 | stage 2: area tier 66 features, sector tier 1,048, blocks 1,627 with `countUnknown`     |
| 221     | areas answer (1,206 rows)                                                               |
| 227-239 | stage 3: tiers rebuilt as 30 / 48 / 37 / 1,011, parking 4                               |
| 308     | routes answer (8,088 rows)                                                              |
| 314-343 | stage 4: all four tiers and the block layer rebuilt with counts                         |

Alone, the statements cost 39 / 23 / 62 ms (blocks / areas / routes) on the one SQLite worker; a bare
`select nid, grade_counts from blocks` costs 9 ms. The app opens the default IndexedDB VFS
(`src/lib/powersync/db.svelte.ts:148`), which the PowerSync web storage docs list without concurrent reads, so the
worker runs every read in turn. Each `watch()` also runs two setup reads before its first result: `resolveTables`
issues `EXPLAIN <sql>` and a `sqlite_master` lookup unless `triggerOnTables` is passed
(`@powersync/shared-internals` `BasePowerSyncDatabase.ts:783`, `OnChangeQueryProcessor.ts:42`). A mount of the map
queues four watches, so twelve serialized reads.

At 4x CPU throttle (Chrome, 375x667 mobile emulation, no network throttle, 1,781 blocks / 1,209 areas / 8,094
routes, 5 runs PowerSync, 6 runs Zero, ms after the click):

|           | watches start | first pins     | clustered | counts done | layer redraws |
| --------- | ------------- | -------------- | --------- | ----------- | ------------- |
| PowerSync | 108-133       | 376-470        | 472-590   | 679-820     | 14            |
| Zero      | n/a           | 191-240, final | same pass | 266-320     | 7             |

Under throttle the statements still cost 30 / 20 / 45 ms and an `EXPLAIN` 2 ms: Chrome's CPU throttle slows the
page's main thread, not the SQLite worker. The throttled gaps between stages (~100 ms each) are therefore mostly
main-thread work: mapping 1.8k block and 1.2k area rows, `createMapData`'s deriveds, and rebuilding every tier layer
and its donut icons once per stage. A phone slows the worker too, which is why production showed ~1 s per stage.

- **Stage 1, empty map.** `sqlResource` resets to `{ data: [], isReady: false }` and opens a new watch on every mount
  (`src/lib/powersync/resource.svelte.ts:102,108`). The `(map)` layout remounts on `/feed` to `/explore`, so even a
  warm return waits for a fresh read of all three statements, queued behind each other.
- **Stage 2, unclustered pins.** Blocks answer before areas. `createMapData` groups crowded regions through
  `thinned` (`src/lib/map/data.svelte.ts:109`), which walks `areaById` (`:89`); with no areas yet every block falls
  back to `outer(block)`, so the area tier draws one pin per outer area (66) instead of the grouped top level (30).
  Nothing waits for areas: `exploreData.powersync.svelte.ts:130` feeds `blocksResult.data` straight through.
- **Stage 3, clustering.** Areas answer; `thinned` changes and every tier layer is cleared and refilled
  (`src/lib/map/Map.svelte:202`).
- **Stage 4, block stats.** The PowerSync twin counts routes itself (`exploreData.powersync.svelte.ts:65,107-128`)
  and marks counts unknown until routes answer (`:154`). The Zero twin draws them from the block summaries
  (`exploreData.svelte.ts:52,72`, `summary.ts countsFromSummary`), which `map/block-summary` already requires. The
  route read is the most expensive of the three and its stream, `guidebook`, has a lower priority than `map`, so on
  a cold device counts wait for the guidebook too.

The Zero build draws every layer once, already in final form (49-86 ms unthrottled, 191-320 ms at 4x): Zero keeps
its map queries materialized across the remount, and its counts come from the summaries.

## Goals / Non-Goals

**Goals:**

- One draw, in final form, on a warm return to `/explore` on the PowerSync build.
- Counts in the first draw for the unfiltered map, a grade range and "not sent yet".
- No intermediate unclustered pass on a reload.

**Non-Goals:**

- The cost of the first SQLite read after a reload.
- Filters the summaries cannot answer.
- The Zero twin and the location pickers' behaviour beyond what they inherit from `createExploreMapData`.

## Decisions

### D1. Counts from the block summaries, ported from the Zero twin

`exploreData.powersync.svelte.ts` takes the Zero twin's summary path as is: `answersFromSummary`,
`countsFromSummary`, and for "not sent yet" `userAscentList` + `routesByIds` + `withoutRoutes` (all already have
PowerSync twins or are engine-neutral in `summary.ts`). `routeMapList` is enabled only when `!fromSummary`. Unlike
Zero there is no field-device exception: every PowerSync device already holds the routes, so keeping the query on
buys no sync saving, only a 62 ms read. `isLoading`, `matches` and `matchPhase` take the Zero twin's shape.
`countsUnknown` is deleted instead: under an active filter no block draws until `matchPhase` is neither `loading` nor
`unavailable`, so no marker is drawn whose count is not known (the open entity, which every filter keeps, included),
and "not sent yet" draws once the reader's sends are subtracted (a reader not loaded yet, as after a reload, counts as
loading, not as a reader with no sends; ascents already on disk wait for their sent routes before the counts answer). The camera frames from `framedBlocks`, the blocks before that gate: it needs
the open entity's place, not its count, so framing and "Show on map" work while the counts are pending.

Alternative: keep reading routes but start them first. Rejected: still a second draw, and against the spec.

### D2. Blocks wait for areas

In the PowerSync twin, `blocks` is `[]` while no area rows are on hand. Not the phase: on a first sync both reads run
before the rows land, answer empty, and turn `answered` once the `map` stream is confirmed, still holding those empty
results. The blocks read re-ran first (1781 rows) while areas still held 0, so the map drew ungrouped, then regrouped
when the areas read re-ran ~120 ms later. A block always has an area, so blocks without areas is never a final state.
On a local read the wait is one statement (~23 ms unthrottled). Gating in
`createExploreMapData` rather than in `createMapData` keeps the shared map module engine-neutral; the Zero twin
needs no gate (both its queries answer in one flush).

Alternative: one statement returning blocks and areas. Rejected: a new SQL shape and mapper for what a one-line gate
does.

### D3. The map's two watched queries outlive the map, one per database

PowerSync's watch-query docs support this directly: "`WatchedQuery` instances can be shared across components", and
"managing the WatchedQuery externally can extend its lifecycle and allow in-memory caching between components"
(docs.powersync.com, Live Queries / Watch Queries). A `WatchedQuery` exposes its last result synchronously as
`state.data`, with `state.isLoading` false once it has answered (`@powersync/common` `WatchedQuery.d.ts:10`).

`sqlResource` gains `opts.shared?: boolean`. Shared, it takes its `WatchedQuery` from a module-level
`WeakMap<PowerSyncDatabase, Map<string, WatchedQuery>>` keyed by `getPowerSync()` and the existing `key`
(`JSON.stringify([sql, parameters])`), creating it on first use with the same `changedRows` comparator. On mount it
seeds `live` from `state` (`{ data: state.data, isReady: !state.isLoading }`), registers its listener, and on
unmount removes only the listener; the query stays open. `blockMapList` and `areaMapList` opt in; both are
parameterless, so there are exactly two shared queries per database.

A warm return then costs no read at all: the rows are already current, because the watch kept re-running on writes
while the reader was away. No setup reads either (the `EXPLAIN` and `sqlite_master` lookups ran once, on first
open). Sign-out replaces the database (`src/lib/powersync/db.svelte.ts:261`, then `disconnectAndClear` and
`close`). The docs promise watched queries are cleaned up when PowerSync closes, and the `WeakMap` entry dies with
the old database, so the next account cannot see the previous one's rows.

On top of `powersync-sql-read-after-confirm` (a result read before its streams were confirmed is `stale` and cannot
answer; confirmation restarts the watch once), a shared entry records whether it was opened before confirmation. The
first mount after confirmation replaces such an entry with a new watch, so no mount answers from a read taken before
the sync landed, and a reused entry hands its rows on with that same staleness. That restart's first read mostly finds
the rows already on screen: `sqlResource` keeps the same array then (its rows sit in their own signal, apart from the
ready and stale flags), so a reload draws the map once, not once per restarted watch.

Alternatives:

- A copy of the last rows, re-read on mount. Rejected: still a read and a possible second draw on every return. The
  SDK already offers the shared query.
- `triggerOnTables` on every map watch, to skip the two setup reads. Rejected: once the queries are shared the setup
  runs once per session, and a hand-kept table list that misses a table (say `geolocations`) would leave the map
  stale with no error.
- `differentialWatch()`, which keeps object identity for unchanged rows. Not needed: the mappers rebuild objects
  anyway, and the `changedRows` comparator already suppresses unchanged results.

## Result

The same harness after D1 to D3 (4x, 375x667, 6 runs, ms after the click):

|                  | first pins     | final   | layer updates | watches started on return |
| ---------------- | -------------- | ------- | ------------- | ------------------------- |
| PowerSync before | 376-470        | 679-820 | 14            | 4                         |
| PowerSync after  | 161-205, final | 240-299 | 7             | 1 (`anyArea`, unshared)   |
| Zero             | 191-240, final | 266-320 | 7             | n/a                       |

On a Pixel 5 (Android 14, dev build over `adb reverse`, user@, 6 warm returns each): PowerSync 256-273 ms to
322-343 ms, Zero 210-295 ms to 279-369 ms, one pass on both. No "before" run on the phone: the old code was not
served side by side.

After a reload the first non-empty draw is already the grouped top tier, then the blocks, with no second pass.

Open behind a sheet (`/areas/<id>` loaded cold, 4x): with the 1.5 s wait, the sheet's list came 370 and 700 ms before
the pins; without it, 360 and 420 ms before. The map's reads do not hold the sheet back here, but this device already
had the guidebook on disk, and the wait exists for a first sync. The wait stays until a first-sync trace says
otherwise.

The first sync after a sign-in drew twice with the first gate (on the areas phase): the area tier at 68 features, then
32 about 80 ms later. Traced to the stale empty areas read described in D2; gated on rows instead, a fresh sign-in
draws the grouped tier (32) first and once.

Related, not changed here: in that moment every map read reports `answered` and empty from a read taken before the
rows landed, so `resourceOf` can claim an absence for ~100 ms on a first sync.

## Risks / Trade-offs

- [The two queries keep re-running on writes while the map is not shown, ~50 ms of worker time per write burst,
  throttled to one run per 30 ms by the SDK default] → acceptable for two statements, and during a first sync the
  map's own layout usually stays mounted anyway. If a phone trace shows the reruns competing with the guidebook sync,
  pause them while hidden with `updateSettings`.
- [Rows from the previous account after sign-out] → the shared queries are keyed by the database instance that sign-out
  replaces. A test covers it.
- [Summary counts differ from counting routes] → the summary is kept by triggers and `block-summary` already
  specifies equality. The Zero build relies on it in production today.
- [The 4x numbers come from a dev build, where Chrome throttles only the main thread] → after the change, compare the
  same harness before and after. Then confirm once on an Android phone against the production preview.
