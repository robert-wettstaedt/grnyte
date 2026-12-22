## Context

`createStart` (`apps/native/src/sync/start.ts`) opens one account's database at a time. Its `wipe` clears and closes
that database, deletes the files and the stored session, and calls `signedOut` last, so sign-in shows only on a
cleared device. The root layout builds the collections with `buildCollections(db)` from `@grnyte/shared` and hands
them to the screens through `SignedInContext`.

Measured with `@powersync/node` and the real collection library:

- A live query that leaves after the database closed makes its collection log `Could not release subset tracking`
  and retry, three times in the first 3.5 s.
- `collection.cleanup()` while a live query still reads it logs `[Live Query Error] Source collection ... was
manually cleaned up` through `console.error`: a second toast.
- `collection.cleanup()` after the close throws `SyncCleanupError`.

So only one order is silent: the collections lose their last reader, the collections stop, the database closes.

## Decisions

### D1: The start owns the collections

`start(account)` builds them with the existing `buildCollections` and keeps them with the database in `open`. A new
`collections()` beside `database()` answers them. The layout reads them from there. They are built with
`startSync: false`, so building them at the start costs what building them in the layout did.

Alternative: the layout stops its own collections in an effect cleanup. Rejected: the close would have to wait for
React, and the start could not order the two.

### D2: `leaving` asks the screens to go, and the start waits for their readers

A new dependency `leaving: () => void` on `createStart`, called by `wipe` when a database is open, after the stream
is disconnected and before anything is stopped or closed (D4). `native.ts` forwards it to `events.leaving`, as it does `signedOut` and `outdated`. The layout answers it by
rendering nothing in place of the signed-in screens. `signedOut` then shows sign-in as today, after the device is
cleared, and ends the leaving state.

Unmounting is not letting go. The hook's effect cleanup only unsubscribes from its live query; that query leaves its
source collection when it is garbage collected, 1 ms and an idle callback later. So the start does not wait for React.
It waits for what it owns: until no collection has a subscriber (`subscriberCount` 0 on each), polled like the queue
drain beside it, for at most `LEAVE_MS` (2 s, `leaveMs` in a test). Measured in Node: about 6 ms after the unmount.
On a device the idle callback may take up to its 1 s timeout. Measured on the iOS simulator: sign-in showed within
0.9 s of the press on sign-out, twice.

A screen that never leaves must not keep the account's data on the device: after `LEAVE_MS` the wipe goes on. The
collections are then stopped under a reader, which logs the library's error once. That is a defect to see, not to
hide.

`stop` has no caller but the tests. It waits for the readers and stops the collections like `wipe`, without asking
the screens to go: nothing would end the leaving state after it.

The screen is empty from `leaving` to `signedOut`. Sign-in may not show earlier: a sign-in during the clear would
open a database whose files are being deleted.

Alternative: `leaving` answers a promise the layout resolves in an effect. Rejected: it resolves before the readers
have let go, and a layout that is not mounted would never resolve it and hold the wipe.

Alternative: skip the release when the database is closed, in the `unloadSubset` wrapper of
`packages/shared/src/powersync/collections.ts`. Rejected: a release already running when the close arrives still
fails and retries, and the collection is never stopped, so its garbage collection fails later.

### D3: Collections stop before the clear, and a failure there does not keep the data

Once no collection has a subscriber: `Promise.allSettled` over `collection.cleanup()`, awaited, then `disconnectAndClear`
and `close` as today. A failed stop is swallowed in `wipe` and in `stop`, like the failed clear beside it: the close
and the file removal follow either way. A release still reading when the stop arrives ends on its own, the library
checks its stopped flag after each read.

Found while applying: the sync stream is disconnected before the wait, not with the clear. A sign-out has already
removed the session, and a stream left connected through the wait asks for a token there is none for and logs
`Sync error: Not signed in`.

### D4: The stored session goes first, and the screens stay up through the disconnect

Found in code review. The disconnect can wait for a running upload, up to the send's 15 s limit, so `leaving` is
called after it: the signed-in screen stays until then, as before this change. And `wipe` clears the stored session
before anything else, as well as at its end: the wait for the readers makes the clear longer, and an app ended in
the middle of it must find no session at its next start, where the leftover files are then removed.

## Reads and writes

No stream, server read, mutator or remote function changes. No schema change.

## Risks

- A person signing out sees an empty screen until the readers are gone and the device is cleared, up to 2 s more
  than today. Measured on the simulator in the verification task.
- `_layout.tsx` is also edited by the sign-in screens work. The edit here is confined to the collections line and
  the `leaving` state.
