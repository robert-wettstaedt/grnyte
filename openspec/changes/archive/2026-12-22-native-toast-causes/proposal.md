## Why

The native app shows error toasts after a sign-out in development. They point at a real defect and may not be hidden.

After a sign-out the app logs `[PowerSync]: Could not release subset tracking for routes; retrying`, again and
again, and `An error has been detected in the sync handler`. The sign-out closes the account's database first and
shows sign-in last. The screens leave after the close, each live query hands its rows back to its collection, and the
collection asks the closed database which rows to let go. That read fails and is retried with a backoff of up to
30 s, because nothing ever stops the collection. A collection stopped after the close fails too
(`SyncCleanupError`), which is what its garbage collection would do five minutes later.

## What Changes

- The sync start (`apps/native/src/sync/start.ts`) builds the account's collections and owns them beside the database.
- Closing an account's database, on sign-out and on a session ended elsewhere, runs in the reverse order of
  the start: the sync stream is disconnected, the signed-in screens leave, the start waits until no collection has a
  reader, the collections are stopped, and only then the database is cleared and closed. The stored session goes
  first, so a clear cut short by the app's end leaves nothing to start from. The wait has a limit, so a screen that stays cannot keep
  the account's data on the device. `stop` waits and stops the collections the same way, without asking the screens
  to leave.
- The root layout (`apps/native/src/app/_layout.tsx`) takes its collections from the start instead of building them,
  and unmounts the signed-in screens when the start says they must leave.

Nothing here is client-breaking: no URL, remote export, mutator, synced table or `manifest.id` changes.

## Non-goals

- No change to `@tanstack/powersync-db-collection`. Its retry after a failed release is right while the database is
  open; the app must not close the database under a running collection.
- No `LogBox.ignoreLogs`, no lint exception and no log filter.
- The PWA's teardown. It reloads the page on sign-out, so no collection outlives its database there.
- The sign-in screens.
- The launch warning about the deprecated `useLiveQuery` form in the debug screen: the sign-in screens change fixes it.

## Capabilities

### Modified Capabilities

- `sync/native-client`: a sign-out closes the database only after its readers and collections have stopped.

## Impact

- `apps/native/src/sync/start.ts`, `start.test.ts`, `native.ts`
- `apps/native/src/app/_layout.tsx`
