# Proposal

## Why

In the PowerSync build, a raw SQL read (`sqlResource`) can report "answered, empty" from a result it read before the stream's rows were on the device. On a first sync from an empty device database (a fresh sign-in, or a sign-in after a sign-out, which clears the database), the read runs while the tables are still empty. When the stream is confirmed, `resourceOf` treats that empty result as the confirmed answer, and it stays the answer until the watch delivers the rows on its next run.

Measured on 2026-11-29 on the PowerSync dev build (Firefox, `maintainer` test login, two fresh sign-ins), from the moment `map` was confirmed until the rows arrived:

| Read                           | Run 1                       | Run 2  |
| ------------------------------ | --------------------------- | ------ |
| `areaMapList`                  | answered, 0 rows for 418 ms | 178 ms |
| `blockMapList`                 | 114 ms                      | 94 ms  |
| `anyArea` (empty-region check) | 10 ms                       | 2 ms   |

This breaks the readiness rule "Absence is never claimed from incomplete data". Screens that can show a false absence in that window:

- `/explore` (`src/routes/(app)/(shell)/(explore)/(map)/explore/+page.svelte:48`): the empty-region card ("{name} is empty" or "No areas yet", with "Add the first area"), driven by `anyArea`. Its window is short (2 to 10 ms) but it is the screen every sign-in lands on.
- The explore map (`exploreData.powersync.svelte.ts`), the guidebook move and merge sheets, the map-layer form and the create-on-map flow: their area and block lists answer empty for up to about 400 ms. The map itself was already shielded by gating blocks on area rows; the phase is still wrong.
- Every other `sqlResource` read in the same window when its stream confirms while it is mounted: the route lists (`routeList`, `routeMapList`, `areaRouteList`, the by-id read) on the `guidebook` stream. Not measured; same code path.

TanStack reads (`psResource`) showed no false absence in the same runs: a stream is confirmed only after `copiedIn()` has drained every collection's tracking table, and the drain commits to the collection in the same transaction. That holds only while nothing writes through a TanStack collection (design, Non-Goals). The defect is in the raw SQL path only.

## What Changes

- A `sqlResource` result counts as the confirmed answer only if its read started after every stream it names was confirmed. When the last of its streams is confirmed while it is mounted, the resource restarts its watch once, keeps showing the rows it holds, and answers from the new watch's first result.
- That first result is always delivered, even when it is empty (`changedRows` already guarantees this per watch). So a stream that synced zero rows for a table still answers "empty", one read later, instead of waiting for a table change that never comes.
- Offline answers from disk and the per-query latch are unchanged. `psResource` is unchanged.

## Non-goals

- Changing when a stream is confirmed (`confirmStreams`, `copiedIn` in `db.svelte.ts`).
- The Zero build.
- The explore map's own gating of blocks on area rows (kept; it fixes the staged draw, not the phase).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sync/query-readiness`: a confirmation makes only results read after it answers.

## Impact

- Code: `src/lib/powersync/resource.svelte.ts` (`sqlResource` and `resourceOf`), and `src/lib/powersync/resource.svelte.test.ts` (new `sqlResource` cases; none exist today). No entity module, route, table, mutator or remote function changes.
- Cost: one extra run of each mounted SQL read when its streams confirm, once per stream per session. Online, after a reload with rows already on disk, a SQL read reaches "answered" one read later than today (about 100 to 400 ms for the map lists, measured above); its rows stay on screen as "arriving" meanwhile, so nothing blanks or moves.
- Deploy: client only.
