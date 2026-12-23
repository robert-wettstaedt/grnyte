## Why

A person signs out of the native app and the next one signs in shortly after. If a renewal from before the sign-out is
refused at that moment, the device is cleared a second time, and the new session goes with it. The person lands back on
the sign-in screen. Reproduced in `start.test.ts` with the real auth client.

1. `sessionEnded` in `apps/native/src/sync/start.ts` stops waiting after 5 s, but auth-js tries the renewal again for up to
   30 s.
2. The sign-out clears the device, so nothing is stored any more.
3. The renewal is refused. auth-js finds no valid session, removes what it has and sends a second `SIGNED_OUT`.
4. That starts a second `wipe()`. It deletes the session and the database file of whoever signs in while it runs.

## What Changes

- `start.ts` remembers that the device was cleared, until an account signs in or its database opens. A `SIGNED_OUT` in
  that time clears nothing: there is nothing left to clear.
- Every other `SIGNED_OUT` clears the device as before, also one that comes before the account's database opened. The
  start and the refusal of a contested sign-in rely on that.

## Non-goals

- Making `start()` or the storing of a session wait for a wipe. A late renewal that stores its session after the wipe would
  sign the old account in again.
- The few storage calls inside auth-js between its look at the stored session and its `SIGNED_OUT`. A session stored
  exactly there can still be removed, by the library itself or by the wipe that follows. Closing that needs a change in the library.

## Impact

- `apps/native/src/sync/start.ts` and its test. No route, table, message or remote function changes.
