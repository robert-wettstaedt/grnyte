# Design

## Context

Line numbers in this design are at commit 44bc1cdf, where the investigation ran; the change was later rebased onto `powersync-read-survives-close`.

- `resourceOf` (`src/lib/powersync/resource.svelte.ts:189`) is shared by `psResource` and `sqlResource`. Online it settles when the live result is ready and every named stream is confirmed (`:217`): `live.isReady && streams.every(streamConfirmed)`. Nothing says whether that result was read before or after the stream's rows landed.
- `sqlResource` (`:95`) starts a PowerSync watch per statement and parameters (`:106`). Read in the installed SDK source (`@powersync/web` 2.6.0, its `@powersync/shared-internals` 1.5.0, `lib/client/watched/OnChangeQueryProcessor.js` and `AbstractQueryProcessor.js`), since the official watch-query docs do not cover it: a watch runs its statement once at start (`triggerImmediate: true`), then after each change to a table it reads, throttled by 30 ms by default; `onData` fires only when `checkEquality` reports a change; once the watch is closed, a run still in flight returns without calling `updateState`. `changedRows` (`src/lib/powersync/rows.ts:10`) answers "changed" for a comparator's first result, so every new watch delivers its first result, even an empty one.
- `streamConfirmed` (`src/lib/powersync/db.svelte.ts:240`) turns true once the stream synced this session and `copiedIn()` saw no collection change left to take in (`confirmStreams`, `:278`). `copiedIn()` covers the TanStack collections only; a raw SQL watch is not among them, so its re-run can land after the confirmation.
- The cause, then: on a first sync the watch's first result is read from empty tables; the confirmation arrives before the watch's re-run; `:217` settles on the stale empty result and `resolvePhase` reports `answered, empty` until the re-run delivers rows.
- Trap: a stream that syncs zero rows for a table writes nothing to it, so the watch never re-runs. A rule that only waits for "the next result" would leave a genuinely empty region loading forever.

## Goals / Non-Goals

**Goals:**

- No `sqlResource` reports `answered` from a result read before its streams were confirmed.
- A genuinely empty result still answers, promptly.
- The existing readiness tests stay green unchanged.

**Non-Goals:**

- `psResource`: measured clean, see the proposal. Why it is clean today: `@tanstack/powersync-db-collection` 0.2.12 (`src/powersync.ts`, `flushDiffRecordsWithContext`) writes the tracked rows to the collection, deletes them from the tracking table and calls the collection's `commit()` in one write transaction, so once `copiedIn()` counts zero, the commit has happened. In `@tanstack/db` 0.15.1 (`src/sync-receipt.ts`) a committed sync transaction becomes visible at once unless a persisting optimistic transaction holds the collection. The app never writes through a TanStack collection (writes go to SQLite: `write.powersync.ts`, `queue.ts`), so none does. If that changes, `copiedIn()` must wait for visibility too, or `psResource` gets the same false absence.
- Changing the stream confirmation itself.

## Decisions

### D1. Mark each SQL result with whether its read started confirmed, and restart the watch on confirmation

`sqlResource` derives `streamsConfirmed` (every stream it names is confirmed) and reads it in the watch effect, so the watch restarts once when it flips. The watch records `stale = !streamsConfirmed` at start and every delivery carries it: `live = { data, isReady: true, stale }`. `resourceOf` settles online only when `!live.stale` (TanStack's `live` has no such field and is unaffected).

On a restart caused only by the confirmation (same statement and parameters, on the same open database), the effect keeps `live.data` and `isReady`, sets `stale: true`, and lets the new watch overwrite it. The old watch's listener is removed and the watch closed first, so a late result from it cannot arrive afterwards (the SDK also drops a closed watch's in-flight run, see Context). A change of statement or parameters clears the data, as today (`:107`), and so does another database: an account switch that skips the reload closes one database and opens the next in the same tick, and the last account's rows must not stand in, latched, for the next one's.

During the gap the phase is what it would be for any unconfirmed read: `arriving` with rows on hand, `loading` with none (`resourceOf`'s status rule at `:229`). A genuinely empty region therefore shows loading for one read, then the new watch's first result answers it empty: the trap is handled because a new watch always delivers its first result.

`stale` is computed at watch start rather than from "a result arrived after the flip", because the phase getter can run between the confirmation and the effect's re-run; a flag set when the read began is already true then.

Alternatives:

- Wait for the next delivery after confirmation without restarting: hangs a genuinely empty result (the trap). Rejected.
- A one-shot `getAll` on confirmation beside the running watch: a re-run of the old watch that started before the sync can deliver after the one-shot and put the empty result back. Rejected.
- Add the SQL watches to what `copiedIn()` waits for: the watch has no queue to drain, and the confirmation would then depend on every mounted read. Rejected.
- Settle on "confirmed and non-empty" and otherwise wait: an empty result is the one this rule exists for. Rejected.

### D2. Offline and the latch stay as they are

Offline, `resourceOf` answers from disk on `everSynced` (`:217`); `stale` is not consulted there, since offline nothing more is coming. The latch (`:218`) is set only when settled, and settled now needs a result that is not stale, so it cannot latch the stale one; once latched, a later restart cannot unsettle it.

Confirmation drops only when the database closes (`closeCurrent` in `db.svelte.ts` clears `db` and `confirmed` before its first await), and a sign-out or an account leave does that while the page is still mounted. The watch effect re-runs on that drop. It opens nothing then: this change builds on `powersync-read-survives-close` (PR 1207), whose `powerSyncOpen()` gate starts no watch while no database is open and whose `resourceOf` holds the last data and phase until the page reloads. A first version of this change skipped the restart on a drop itself; with that gate the skip was redundant and was removed. Only a later rise (another account's database confirming without a reload) opens a new watch.

## Risks / Trade-offs

- [One extra statement run per mounted SQL read when its streams confirm] → once per stream per session; the map's heaviest reads cost about 100 to 400 ms on the dev build. Rows on hand stay on screen as arriving meanwhile.
- [Something gates on `answered` of a SQL read and now waits one read longer after a reload] → the map's single draw (`explore-map-single-draw-powersync`) gates on area rows, not on the phase; check the explore draw in the drive (task 3.1).
- [Firefox timings may differ from Chrome and phones] → the window size varies; the fix does not depend on it.

## Migration Plan

Client only. Rollback is a revert.
