## Why

`apps/native/src/sync/start.test.ts` fails at random, on a busy development machine and in CI. The cause is in the test's
own setup, in three places. None of them is in the app.

1. **A test's auth client outlives it.** The client tries a failed renewal again for 30 s. All tests share the variables that
   hold the answers, the database folder and the stored session. So a renewal left over from one test gets the "refused"
   answer of a later one, signs out, and its app wipes the later test's session and files. What the later test shows depends
   on the moment: `unable to open database file`, `disk I/O error`, or a sign-out that never comes. Seen in a log of the
   wipes: one of three runs had one from an earlier test.
2. **The fake sync service never sends a line.** When an upload fails before the stream is up, PowerSync stops trying and
   starts again at the stream's first line. The real service sends one at once. The fake one holds the stream open in
   silence, so the second try of `remind > is told 0 once an upload leaves nothing queued` never comes.
3. **The waits give up after one second.** Opening a database starts six worker threads. At a load of 80 to 110 on 12 cores
   that took longer, and the same eight tests failed in nearly each of 24 runs. A test that fails this way in the middle of a wipe
   then breaks the next one too, through the shared folder and session.

## What Changes

- Each test's app keeps to its own database folder and stored session.
- Once a test has ended, its auth client gets no answers any more.
- The fake sync service sends one keepalive line on each stream, as the real one does.
- `expect.poll` waits up to 10 s in the native tests, a test may take 30 s and a hook 60 s. The first two faults never end by waiting, so this hides neither.

## Non-goals

- No change to `start.ts` or anything else the app runs.
- No retry of a failed test.
- A narrow variant of the first fault in the app, found in review: a second wipe while the next person signs in. It is #1506.

## Impact

- `skip_specs`: no specified behaviour changes.
