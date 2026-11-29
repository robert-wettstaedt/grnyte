# Proposal

## Why

In the PowerSync build, signing out in one tab crashes a page still open in another (reproduced 2026-11-29, 2 of 3 runs: `/areas/34/routes` in tab B, "Sign out" on `/settings` in tab A). Tab B hears the sign-out and wipes its device data before it reloads. `closeCurrent()` clears the open database handle synchronously, then clears the tables. The cleared `users` row turns the signed-in user id into `undefined`, a TanStack read keyed on it (`userFavoriteList`) rebuilds its query, its builder calls `collections()`, which calls `getPowerSync()`, which throws "PowerSync is not initialized". The page body empties and `logClientError` reports it, about 0.7 s before the reload. Every TanStack read's builder calls `collections()`, so any of them can hit this; the fix belongs in the shared read, not in one entity.

## What Changes

- `db.svelte.ts` tells whether a database is open, reactively (`powerSyncOpen()`): the handle itself becomes reactive, so the flag cannot drift from it.
- `psResource` builds no query while no database is open, so no builder reaches `collections()` then.
- `sqlResource` starts no watch while no database is open. The drive showed its effect re-running during the wipe (`forgetAllSynced` sets state) and calling `getPowerSync()`, a trigger the sibling change's confirmation skip does not cover.
- `resourceOf` (shared by `psResource` and `sqlResource`) keeps the data and phase it last showed while no database is open: a closing database's emptying tables never reach the screen, and the tab leaves on what it showed.
- A test mounts a TanStack read, closes the database the way a sign-out does, and asserts no throw and unchanged data; it is seen red before the fix.

## Non-goals

- Write paths (`write.powersync.ts`): not a mounted read.
- The Zero build.

## Capabilities

### Modified Capabilities

- `sync/query-readiness`: a read on the device keeps what it showed while the device database closes.

## Impact

- Code: `src/lib/powersync/db.svelte.ts`, `src/lib/powersync/resource.svelte.ts`, three cases in the existing `resource.svelte.test.ts`. No entity module, route, schema, mutator or remote changes.
- Deploy: client only, nothing that breaks open tabs.
