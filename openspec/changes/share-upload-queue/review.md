# Plan review

Status: clean (2026-12-21)

Reviewers: reader, grounding, security. Snapshots: round 1 `54b601204`, round 2 `f3b1c0256`, round 3 `3af69caf2`.

## Round 1, the reader's paraphrases

**What this proposes.** The offline queue moves from the web app into `@grnyte/shared`: the uploader, `enqueue`, the shared
entry helpers, and ten mutator entries with their schemas. The entries are for ascents, notifications, comments and emoji, and
favorites. The upload size and type rules move too. The web app keeps its other 23 guidebook entries and builds its table
from the library's plus those. `createUploader` gains an optional `refused` callback for the native app. To fit the library's
rules, a refusal carries its stored name and the web translates it, write ids come from SQLite `uuid()`, and `formError` is
typed by the message catalogue. Users should see no change.

**How the existing system works, per this plan.** A queueable write runs its entry's `apply`, which shows the row on the
device, and stores an intent (mutator name and unparsed args) in the same transaction. The uploader sends intents in order.
Entry hooks say which rows an intent creates, edits, places or needs, so a refusal or drop carries over to dependent writes.
Final answers go to `write_outcomes`, and `db.svelte.ts` builds the refusal notices from there, calling `describe` each time.
The server parses the args again with the same schemas, and `queueable.contract.json` pins one stored shape per mutator
and form.

Both match the intent, and so did the paraphrases of round 2.

## Claims about existing code

| Claim                                                                                             | Result                                                            |
| ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 33 mutators from eight `write/queue.ts` files; ten move, 23 stay                                  | holds                                                             |
| An intent stores unparsed args; `apply` parses them                                               | holds                                                             |
| `db.svelte.ts` is the only non-test reader of `describe`; the subject is rebuilt on each read     | holds                                                             |
| 128 web files use `formError`; 130 files and one lint rule name the zod path                      | holds                                                             |
| `crypto`, `URLSearchParams`, timers, `AbortController` and `findLast` break the library typecheck | holds, probed; `Storage` too, which 1.6 removes first             |
| `uuid()` gives a v4 uuid inside a Node write transaction, and is in the web's wasm files          | holds for the two builds the app loads                            |
| `@powersync/common` and Node database types are assignable                                        | holds                                                             |
| `parentlessHref` values are ids and coordinates                                                   | holds, plus a safe `estimated` flag                               |
| `deleteCommentQueue` reads only `commentId`                                                       | holds                                                             |
| `write_outcomes.cause` is stored together with the outcome                                        | holds                                                             |
| No open branch touches the queue                                                                  | holds: the two branches with queue diffs are already in `develop` |
| `queue.test`, `queue.devicerows` and `queue.comments` need no web code                            | holds                                                             |
| `queue.favorites` needs no web code                                                               | contradicted, P2                                                  |
| Only the inbox case of `queue.server.test` needs web code                                         | contradicted, P3                                                  |
| The native app adds nothing to the guidebook                                                      | contradicted, P1                                                  |

## Findings

| #   | Raised by                   | Place               | Severity   | Claim                                                                                          | Status       | Reason                                                                                                                                  |
| --- | --------------------------- | ------------------- | ---------- | ---------------------------------------------------------------------------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | reader                      | design 1, proposal  | blocker    | the native map creates a block by long press (#1292), so "screens nobody has planned" is wrong | fixed        | the entry moves with #1292; reason corrected, scope kept                                                                                |
| P2  | reader, grounding           | tasks 4.5           | blocker    | one `queue.favorites` case queues `routes.create`, which the library's table lacks             | fixed        | the case stays in the web app                                                                                                           |
| P3  | reader, grounding           | design 7, tasks 4.5 | blocker    | the emoji case of `queue.server.test` uses the web's `toEventRow`                              | fixed        | it reads the card with the shared `cardRow`                                                                                             |
| P4  | reader                      | design 8            | blocker    | a refused edit retried after its mark takes itself as its `cause` and loses its message        | out of scope | the bug is real and older than this change; the fix added after round 1 was unsafe (P11, P12) and is taken out; listed under Discovered |
| P5  | reader                      | design 8, tasks 5.1 | major      | nothing says what a throwing `refused` does; it would hold the queue                           | fixed        | caught, not awaited; a case in 5.1                                                                                                      |
| P6  | reader                      | tasks 5.1           | apply-note | the uploader cases belong in `queue.server.test.ts`                                            | apply-note   | file name corrected                                                                                                                     |
| P7  | reader                      | tasks 1.4           | apply-note | the build target comment in `vite.config.ts` names the regex                                   | apply-note   | added to 1.4 and `x-paths`                                                                                                              |
| P8  | security                    | tasks 1.1           | apply-note | one wrong shape per mutator can miss a loosened check                                          | apply-note   | one per check for the ten that move                                                                                                     |
| P9  | grounding                   | tasks 7.2           | apply-note | `add-native-app` says Save is not queueable yet                                                | apply-note   | added to 7.2                                                                                                                            |
| P10 | grounding                   | tasks 8.4           | apply-note | survivors may be killed by suites that stay in the web app                                     | apply-note   | noted under 8.4                                                                                                                         |
| P11 | reader, grounding, security | design 8, task 5.1  | blocker    | an undone removal loses its refusal the same way, so `sendEdit` is not the only path           | fixed        | the fix is taken out; design 8 names both paths                                                                                         |
| P12 | reader, grounding, security | design 8, task 5.1  | major      | sending a refused edit again can apply a dismissed one, or refuse a corrected or later one     | fixed        | the fix is taken out; Discovered lists what a safe one must hold                                                                        |
| P13 | reader, security            | design 8            | apply-note | an async callback's rejection is not caught                                                    | apply-note   | the callback's comment says it handles its own                                                                                          |
| P14 | reader, grounding           | tasks, Discovered   | major      | without a checkbox and an issue number the gate never sees the found bug                       | apply-note   | checkbox added, so the gate fails until the issue exists                                                                                |
| P15 | reader, grounding           | design 11, task 1.2 | apply-note | merging the two count queries breaks the fake that guards the sign-out drain                   | fixed        | the merge is dropped, both queries stay                                                                                                 |
| P16 | reader                      | tasks, Discovered   | apply-note | after a refused restore the writes dropped with its row vanish without a notice                | apply-note   | added to the item                                                                                                                       |

Round 2 confirmed P1, P2, P3 and P5. After it, decisions 11 (remove first) and 12 (where the tests look) and the "Test first" lines
were added. Round 3 covered them and confirmed every earlier row; security and grounding had nothing above an apply note. The
review stops there: the one major finding was about how the found bug is recorded, not about the approach.

After the review, design 6, its risk and task 7.2 were pointed at #1374 for the check on Hermes. The approach did not change.
