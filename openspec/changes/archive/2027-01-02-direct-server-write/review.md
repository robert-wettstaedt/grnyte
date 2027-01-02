Status: clean

## Round 1

Snapshot: 3f7e866fac2622f210ec1eb2b3519443e8a65782

Reader's paraphrase, "What this proposes": The native app gets one function that posts a named mutator with its args straight to `/api/sync/mutate`, without the offline queue. It answers saved (with the server's data), refused (message, field, conflicts) or offline. It reuses the queue's sender, keeps the write id for 60 s after an unanswered write so that a second press applies once, and waits up to 5 s for the device to hold a saved write. A form hook turns the answer into "saving", field errors and the leave guard. No product screen uses it yet; two buttons on the debug page send real writes for the device check.

Reader's paraphrase, "How the existing system works": The native app saves only through a queue of offline writes that knows 14 mutators. Its uploader posts each one through `createSend`, which checks the account, renews a refused token once and gives up after 15 s. The server route runs any mutator of its registry and applies one write id once (`applied_writes`), so it already accepts writes that no queue knows. The PWA sends such writes with `write()`: an offline check, a kept write id, and a catch-up with the sync before it answers. Edit forms on native save through `saveQueued` and `useQueuedSave`, with `useSubmit` for busy and refusal and `useLeaveGuard` for leaving.

Claims: 32 checked by grounding, 29 hold, 3 contradicted (#P1, #P2, #P3), none missing.

| id   | raised by         | where                     | severity   | claim                                                                                           | status     | ruling                                                                                                                |
| ---- | ----------------- | ------------------------- | ---------- | ----------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------- |
| #P1  | grounding         | proposal.md Why           | blocker    | The PWA queues creates, deletes, moves, merges and topo writes; they are not online only there  | fixed      | Proposal and spec now say the native app sends what its own queue does not keep, and name the difference from the PWA |
| #P2  | grounding, reader | design.md Look, tasks 5.1 | blocker    | The debug page ships in every build, and the button deletes real data; out of the issue's scope | fixed      | Buttons dropped. The device check uses an uncommitted probe; the hook carries a fallow-ignore                         |
| #P3  | grounding, reader | design.md 2               | blocker    | `reason(null)` is `error_generic_title`, not the server error                                   | fixed      | `refusalOf` words a missing message as `error_server_title`                                                           |
| #P4  | grounding, reader | design.md 2 and 3         | major      | A 401 answered after a lost resend loses the write id                                           | fixed      | A 401 counts as unanswered and keeps the id; task 2.2 and a scenario                                                  |
| #P5  | grounding, reader | design.md 2               | major      | Bare framework errors ("Error: 429") would show as text                                         | fixed      | Only a catalogue key is worded; anything else is the server error; task 4.1 and a scenario                            |
| #P6  | grounding, reader | design.md 4               | major      | A rejected catch-up turns a saved write into an error                                           | fixed      | `caughtUp` catches and resolves; task 2.3 and a scenario                                                              |
| #P7  | grounding         | tasks.md                  | major      | New files not marked create                                                                     | fixed      | Tasks say "Create"                                                                                                    |
| #P8  | reader            | design.md 6               | major      | Nothing says what happens when the form is left while the write is out                          | fixed      | Dialog for a refusal, toast for a save, callbacks only while open; new requirement and check in 6.1                   |
| #P9  | reader            | design.md 7               | major      | A committed first caller was not recorded                                                       | fixed      | No caller is committed any more (#P2)                                                                                 |
| #P10 | grounding         | tasks 1.2                 | apply-note | `language` must be wired in the same task                                                       | apply-note | Folded into 1.2                                                                                                       |
| #P11 | both              | design.md                 | apply-note | `parseConflicts` does not fit an array                                                          | apply-note | Conflicts pass through                                                                                                |
| #P12 | both              | design.md 6               | apply-note | `saveFailed()` would vibrate twice                                                              | apply-note | Only for conflicts                                                                                                    |
| #P13 | grounding         | design.md 2               | apply-note | Source of `offline()` unnamed                                                                   | apply-note | `isOffline(db.currentStatus)` named                                                                                   |
| #P14 | reader            | design.md 6               | apply-note | Signature lacked `onConflicts`; folder limit not discussed                                      | apply-note | Options object; the new folder is explained                                                                           |

## Round 2

Snapshot: ebe3089cac865b7590861fa7668e1944e210b2f5

After this snapshot the owner decided full parity with the PWA: every write the PWA queues comes into the native queue in a change of its own. The proposal and the first requirement were narrowed to writes that are online only in the PWA too. The mechanism did not change.

Reader's paraphrase, "What this proposes": The native app gets `write(name, args)`, which posts a mutator straight to `/api/sync/mutate` instead of queueing it. It answers saved (with data), refused (message, field, conflicts) or offline. It shares the queue's sender, which now also sends the language. It keeps an unanswered write's id for 60 s (no answer, 5xx or 401) and waits up to 5 s for the sync after a save. A caller-less hook, `useServerSave`, feeds this into the form parts, and shows a dialog or toast if the form was left meanwhile. Nothing visible ships, and the device check uses an uncommitted probe.

Reader's paraphrase, "How the existing system works": Native saves only through a queue that knows 14 mutators and is uploaded through `createSend` (account check, one token renewal, 15 s limit). The server route runs any registered mutator and applies a write id once. The PWA's `write()` does the same job online, with an offline check, a kept id and `catchUp`, but it is tied to Svelte. Native edit forms save through `saveQueued` and `useQueuedSave`, on top of `useSubmit` and `useLeaveGuard`, and `RefusalNotices` reports refusals of queued writes.

Claims: 22 in the diff, 21 hold, 1 too broad (#P15). Grounding: clean. #P1 to #P9 confirmed fixed by both.

| id   | raised by         | where                  | severity   | claim                                                                                      | status     | ruling                                                                                          |
| ---- | ----------------- | ---------------------- | ---------- | ------------------------------------------------------------------------------------------ | ---------- | ----------------------------------------------------------------------------------------------- |
| #P15 | reader, grounding | design.md 3            | blocker    | "A write sent here has no deduplication key" is wrong for creates with a `uuid`            | fixed      | Sentence corrected; the rule for a key in the args is in design 3 and task 5.1                  |
| #P16 | reader            | spec, design.md 6      | major      | A form left by signing out would still show a dialog, over sign-in or for the next account | fixed      | `isOpen()` in `SignedInContext`; nothing is told once the account closed; scenario and test     |
| #P17 | reader            | design.md 6, tasks 4.2 | major      | The hook can be tested in jsdom, and "saved after leaving" was verified nowhere            | fixed      | `useServerSave.test.ts` with six cases in 4.2; 6.1 checks the toast too                         |
| #P18 | both              | design.md 6            | apply-note | Wrong kind of fallow comment                                                               | apply-note | `fallow-ignore-file unused-file`                                                                |
| #P19 | grounding         | spec                   | apply-note | The delta would disagree with `sync/offline-writes` after archiving                        | fixed      | Moot after the owner's decision: the requirement again covers only what that spec does not keep |

## Round 3

Snapshot: 33a23c44ba301e4a8d97e6fc05b56a37c9173576

Reader's paraphrase, "What this proposes": The native app gets `write(name, args)`, which posts a named mutator straight to `/api/sync/mutate` instead of putting it in the offline queue. It is meant only for writes that need a connection in the PWA too. It answers saved (with the server's data), refused (message, field, conflicts) or offline, and keeps nothing on the device. It shares the queue's sender, which now also sends the language. An unanswered write keeps its id for 60 s, and a saved one waits up to 5 s for the sync. A hook without a caller, `useServerSave`, feeds this into the existing form parts. If the form was left meanwhile it shows a dialog or a toast, and nothing once the account's database has closed. Nothing visible ships; the device check uses a probe that is not committed.

Reader's paraphrase, "How the existing system works": The native app saves only through a queue that knows 14 mutators. Its uploader posts each write through `createSend`, which checks the account, renews a refused token once and stops after 15 s. The server route runs any registered mutator and applies one write id once. The PWA queues most guidebook writes and sends the rest with `write()`: an offline check, a kept write id and a catch-up with the sync, all tied to Svelte. Native forms save through `saveQueued` and `useQueuedSave`, on top of `useSubmit` and `useLeaveGuard`, and `RefusalNotices` reports refusals of queued writes.

Claims: 15 in the diff, 13 hold, 2 contradicted (#P20). Every earlier row confirmed by both. Both say the mechanism, the spec and the tasks hold.

| id   | raised by | where           | severity                           | claim                                                                                                                                              | status     | ruling                                                                    |
| ---- | --------- | --------------- | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------- |
| #P20 | both      | proposal.md Why | blocker (by the contradicted rule) | The PWA has no write that edits a parking spot, and it queues only a topo's lines, order and deletion, not `topos.create` and `topos.replaceImage` | fixed      | Two phrases in the proposal corrected; spec, approach and tasks unchanged |
| #P21 | reader    | design.md 6     | apply-note                         | `isOpen()` should also cover a form that is still mounted                                                                                          | apply-note | Under task 4.2                                                            |
| #P22 | both      | design.md 6     | apply-note                         | The fallow comment may be stale because the test imports the hook                                                                                  | apply-note | Under task 4.2                                                            |
| #P23 | grounding | tasks 5.1       | apply-note                         | "Only online only in the PWA" is per call: photos attached send directly                                                                           | apply-note | Task 5.1 reworded                                                         |

Marked clean after round 3, the last: the one finding above apply-note was a wording error about the PWA in the proposal's background, fixed without touching what the severity rule protects.

Subtract: the change adds and removes nothing that exists, except that `sync/send.ts` moves; no code in the touched groups became removable. Test first: every test file is named in its task and seen red there.

Clean: 2027-01-01
