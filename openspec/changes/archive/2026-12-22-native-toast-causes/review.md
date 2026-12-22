# Plan review: native-toast-causes

Status: clean (2026-12-22)

## Rounds

- Round 1: snapshot `a8cbd9d0f38fa1ba8e3b4f57e7339288ce972687`, reviewers reader, grounding. 1 blocker and 2 majors fixed (P1 to P3), 3 apply-level rows fixed in the plan (P4 to P6), 2 apply notes (P7, P8).
- Round 2: snapshot `3dd03330a277a386745ebfabe46a9d7fdc31751a`, reviewers reader (fresh), grounding. Clean: P1 to P6 confirmed; 3 apply notes (P9 to P11), 1 nit fixed (P12).
- Subtraction: task 2.6 removes the layout's `buildCollections` call and import; nothing else the tasks touch is removable. Test first: tasks 2.2 and 2.3 are written and seen red before 2.4.
- Apply: the stream disconnects before the wait for the readers (design D3, last paragraph); the simulator figure replaced the forecast in D2. No other edit since round 2.
- Apply, after the rebase onto background sending: the open account is taken off in the same tick a wipe starts, before the early session clear.
- Apply, after code review: design D4 replaced (the live query form left this change; `leaving` after the disconnect; the stored session cleared first).

## Findings

| #   | raised by         | file:line         | severity   | claim                                                                                                                                                        | status     | reason/evidence                                                                                      |
| --- | ----------------- | ----------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ---------------------------------------------------------------------------------------------------- |
| P1  | reader, grounding | design.md:34-35   | blocker    | Unmounted screens have not let go: the hook only unsubscribes, its live query leaves the source at garbage collection, so the stop logs `[Live Query Error]` | fixed      | D2 rewritten: the start waits until no collection has a subscriber, at most `LEAVE_MS`               |
| P2  | reader            | tasks.md:7-9      | major      | A test reader that calls `cleanup()` lets go at once, so the test passes while the app fails                                                                 | fixed      | Task 2.2 names a reader that only unsubscribes, with `gcTime: 1`; 2.7 mutates the wait               |
| P3  | reader            | design.md:31-36   | major      | `leaving` as a promise has no limit: an unmounted layout holds the wipe for good                                                                             | fixed      | `leaving` answers nothing; the wait is the start's own and bounded; spec scenario and task 2.3 added |
| P4  | reader            | design.md:31      | apply-note | `stop` has no production caller and nothing ends a leaving state after it                                                                                    | fixed      | D2: `stop` does not call `leaving`                                                                   |
| P5  | reader, grounding | tasks.md:20-22    | apply-note | The launch check looks only for the deprecation warning; the new form has a hot render path warning                                                          | fixed      | Task 3.2 checks for no toast and no `[useLiveQuery]` line                                            |
| P6  | grounding         | tasks.md:7-9      | apply-note | The first red would be a missing function, not the order                                                                                                     | fixed      | Tasks reordered: 2.1 adds the surface, 2.2 is the red test                                           |
| P7  | grounding         | design.md:47-48   | apply-note | D3 swallows a failed stop in `wipe` only; in `stop` a rejection would skip the close                                                                         | apply-note | Apply note under task 2.4, D3 covers both                                                            |
| P8  | reader            | tasks.md:20-22    | apply-note | A session ended elsewhere is never driven in the app                                                                                                         | apply-note | Apply note under task 3.2: same `wipe`, covered by 2.2                                               |
| P9  | grounding         | tasks.md:16       | apply-note | With no live query on screen the wait ends before React unmounts the screens                                                                                 | apply-note | Apply note under task 2.4: yield once first                                                          |
| P10 | reader            | design.md:61-63   | apply-note | `Promise.all` with a swallowed rejection lets the close overtake the other stops                                                                             | apply-note | `Promise.allSettled`, apply note under task 2.4                                                      |
| P11 | reader            | tasks.md:9-12     | apply-note | A reader that has not loaded queues no release, so "no error" passes under today's order                                                                     | apply-note | Apply note under task 2.2                                                                            |
| P12 | reader            | proposal.md:20-21 | nit        | The proposal says the screens leave on `stop` too                                                                                                            | fixed      | Proposal reworded                                                                                    |

## Paraphrases

Round 1 (reader):

- What this proposes: The debug screen's one `useLiveQuery` call moves from the deprecated dependency-array form to
  `useLiveQuery({ query })`. The sync start takes over building and owning the account's collections. When an
  account's database closes, the start first asks the root layout to unmount the signed-in screens and waits for
  that (`leaving`). It then stops the collections, and only then clears and closes the database. The person sees an
  empty screen in between, and sign-in appears last.
- How the existing system works, per this plan: `createStart` holds one open account database. The root layout builds
  TanStack DB collections over it and passes them to the screens by context. On sign-out, `wipe` clears and closes
  the database, deletes the files and the session, and only then calls `signedOut`, which removes the screens. The
  live queries therefore release their rows against a closed database. The collection logs an error and retries for
  good, because nothing stops it.

Round 2 (reader):

- What this proposes: The debug screen's only `useLiveQuery` call moves to `useLiveQuery({ query })`, which removes
  the deprecation warning. The sync start builds and owns the account's collections beside its database, and the root
  layout reads them from there. When an account's database is wiped, the start calls `leaving`, and the layout
  renders nothing. The start then polls until no collection has a subscriber, for at most 2 s, stops the collections,
  and only then clears and closes the database. Sign-in still appears last, and a reader that never leaves cannot
  stop the data from being removed.
- How the existing system works, per this plan: `createStart` keeps one account database open, and the root layout
  builds the collections over it and passes them down by context. On sign-out, `wipe` clears and closes the database,
  deletes the files and the stored session, and calls `signedOut` last, which is what removes the screens. The live
  queries therefore release their rows against a closed database, which logs an error and retries for good, because
  nothing stops the collection. Unmounting a screen only unsubscribes from its live query. The query leaves its
  source collection later, when it is garbage collected.
