## 1. Deprecated live query form

- [x] 1.1 Left to the sign-in screens change, which rewrites the same call

## 2. Close after the readers (test first)

- [x] 2.1 `start.ts`: `open` holds the collections and `collections()` answers them; `leaving` and `leaveMs` are
      dependencies, not yet used. `start.test.ts` passes `leaving`
- [x] 2.2 `start.test.ts`: a reader that leaves as the hook does: a live query on `app.collections()` with
      `gcTime: 1`, subscribed, that only unsubscribes when `leaving` is called. After `signOut`, and after a wipe from
      a session ended elsewhere, the database logged no error, `console.error` was not called and the collection's
      status is `cleaned-up`. Seen red against today's order
  - Apply note: a reader that calls `cleanup()` on its live query lets go at once and proves nothing
  - Apply note: the reader has loaded its rows before `signOut`; a release is queued only for a loaded reader
  - Apply note: the table holds a row, so the clear changes it under a running collection: that is the second
    sign-out error, `An error has been detected in the sync handler`, from the same cause
- [x] 2.3 `start.test.ts`: a reader that never unsubscribes; `signOut` still answers `signedOut`, the files and the
      stored session are gone. `leaveMs` short. Seen red with the wait unbounded
- [x] 2.4 `start.ts`: `wipe` calls `leaving`; `wipe` and `stop` wait until no collection has a subscriber, at most
      `LEAVE_MS`, then stop the collections, then clear and close
  - Apply note: a rejected collection stop is swallowed in both, so `stop` still disconnects and closes
  - Apply note: `Promise.allSettled`, so one failed stop does not let the close overtake the others
  - Apply note: yield once before the first subscriber check, so screens without a live query unmount first
- [x] 2.5 `native.ts`: `events.leaving`, a no-op by default, passed to `createStart`
- [x] 2.6 `_layout.tsx`: collections from `app.collections()`, which removes its `buildCollections` call and import; `events.leaving` renders nothing in place of the
      signed-in screens; `signedOut` ends the leaving state
- [x] 2.8 Code review: `leaving` after the disconnect, the stored session cleared first, `drain` answers 0 for a
      database a wipe took. 2.2 asserts the first two, each seen red
- [x] 2.7 Mutation check, each seen red in 2.2 and reverted: no `leaving` call, no wait for the readers, no
      collections stop

## 3. Verification

- [x] 3.1 prettier, eslint, vitest in `apps/native`, typecheck, `lint:unused`, `lint:duplication`, `lint:health`
- [x] 3.2 Simulator, debug build on this change's Metro: sign out from the debug screen
      shows no toast and Metro logs no `Could not release subset tracking` and no `[Live Query Error]` in the minute
      after; sign in again works; the time the screen is empty is measured and written into the pull request
  - Apply note: a session ended elsewhere runs the same `wipe`; it is covered by 2.2 and not driven
