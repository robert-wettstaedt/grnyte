# Design

## Where the throw comes from

`closeCurrent()` sets `db = undefined` before `await disconnectAndClear()`. The clear deletes rows that the collections then sync out; a read whose deps derive from those rows (the signed-in user's id from `users`) re-runs `useLiveQuery`'s builder, and every builder starts with `collections()` -> `getPowerSync()`.

## What `useLiveQuery` does (installed `@tanstack/svelte-db` 0.5.11, `dist/useLiveQuery.svelte.js`)

- The builder runs inside a `$derived` that also reads the deps, so any dep change re-runs it, and a throw there reaches whatever reads `data`.
- A builder that returns `undefined` is the documented conditional query (package `skills/svelte-db/SKILL.md`). Its snapshot is `DISABLED_SNAPSHOT` (`@tanstack/db` `live-query-observer.js`): `status: 'disabled'`, `isReady: true`, `data` becomes `[]`. So a gated read reports ready and empty: without a hold it would claim an answer of none.

## Decision: gate in `psResource`, not in `collections()`

- Rejected: `collections()` falling back to the last built collections while no database is open. A new subset load on them runs `rebuildTracking` against a database being cleared and closed, a second failure mode.
- Rejected: per-entity guards (13 resource modules).
- Rejected: `powerSyncStatus() != null` as the flag. `status` is cleared with `db` but set only at the first status event after open, so every read's first query would wait for it.
- Chosen: one reactive flag, `db` itself made `$state.raw`, so nothing new has to be kept in step with it. `psResource` passes `undefined` to `useLiveQuery` while it is false (as it does when disabled), so no builder runs. `getPowerSync()` keeps throwing for real misuse.

## Decision: hold, do not blank

The gate alone is not enough: the disabled snapshot is ready and empty (above), so `resourceOf` would answer "none" for a read latched earlier. A read left running would show the clear emptying its rows (the "rows drop to 0" in the repro), which the layout could read as an answer of none. `resourceOf` holds its last data and phase while no database is open. Before the first open no read has shown anything, so nothing is held and the read is `loading`, as today.
