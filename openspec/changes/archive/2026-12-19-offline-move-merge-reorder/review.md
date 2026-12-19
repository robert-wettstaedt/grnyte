# Plan review: offline-move-merge-reorder

Status: clean

## Rounds

- Round 1, snapshot `f30ef757`: reader, grounding, security. 7 blockers, 7 majors, 8 apply-notes, 1 nit; all blockers
  and majors fixed, apply notes written into `tasks.md` or fixed in the text. Re-review sent.
- Round 2, snapshot `4a8cf909`: reader (fresh), grounding, security. 0 blockers, 2 majors, 5 apply-notes, 1 nit.
  #P13 reopened and fixed again (spec text); the survivor-gate major sits on round 1's #P8 fix and is
  implementation-level, written as an apply note. All round-1 fixes otherwise confirmed. Re-review sent.
- Round 3, snapshot `a9d91260`: reader (fresh), grounding, security. 0 blockers, 1 major (#P31, open), 1 apply-note.
  Security clean; grounding clean above apply-note. Cap of 3 rounds reached with #P31 open; the user chose to fix and re-review.
- Round 4, snapshot `287cb9c0`: reader (fresh), grounding, security. #P31 confirmed fixed. Security and grounding
  clean; the reader's one major (#P33) sits on #P31's fix, and the spec already requires its behaviour, so it is an apply
  note under the convergence stop. Review clean.
- After round 4: subtractions and test seams written into `tasks.md`, and design 1 names where the reorder base lives,
  at the user's request; none changes spec behaviour. Status stays clean.

## Paraphrases

Round 1 (reader), verbatim:

**What this proposes.** Queue the eight structure writes (move and merge of areas, blocks and routes, block reorder,
topo reorder) on the device like the other guidebook writes, each with an optimistic apply and an optional `was`
precondition (parents for a move, overwritten survivor values for a merge, a fingerprint of the shown order for a
reorder), so the server refuses a stale write and answers an already-applied resend as applied. A new `places` queue
hook lets a refused structure write refuse later structure writes on the same rows without touching plain edits. Route
move and merge guard the topo lines they remove by fingerprint instead of count, the merge confirmation is counted on the
device, and the native v1 merge/preview endpoint is removed. A move's Undo cancels an unsent move via `undoes`, and
after it is answered is kept only when no topo line was removed.

**How the existing system works, per this plan.** A queueable mutator has a `QueueEntry` in `powersync/queue.ts` whose
`apply` writes optimistic rows and whose hooks (`creates`, `refersTo`, `removes`, `restores`, `subject`) let the
uploader send intents in order and group refusals: a refused edit refuses later edits of the same `subject`. Rows made
on the device carry a uuid and negative `nid`, resolved on the server via `*Where` helpers in `requireRow`, and edits
carry `was` checked by `fieldEdit`. The eight structure writes are today plain `waitForServer` mutators without `apply`
or `was`, gated off for rows not uploaded; the merge sheet reads counts from the server's merge preview.

Ruling: matches the intent. The `*Where` helpers were the plan's own error (#P3), now `byIdOrUuid`.

Round 2 (reader), verbatim:

**What this proposes.** Eight structure writes are queued on the device like the other guidebook writes, online and
offline: move and merge of areas, blocks and routes, block reorder and topo reorder. Each write applies its result on the
device at once and carries an optional `was` (a move: each row's parent; a merge: the survivor values it overwrites; a
reorder: a fingerprint of the order seen). The server refuses a write whose `was` no longer matches and answers an
already-applied resend as applied. A new `places` hook makes a refused structure write refuse the later structure writes
on the same rows, while plain edits still go. Route move and route merge guard the topo lines they remove with a
fingerprint of those lines and still send `knownTopoLines`; the merge confirmation is counted on the device and the
native v1 merge/preview endpoint is removed. A move's Undo cancels a move never sent, and once answered is offered only
if no topo line was removed.

**How the existing system works, per this plan.** Each queueable mutator has a `QueueEntry` whose `apply` writes
optimistic rows in the intent's transaction and whose hooks (`creates`, `refersTo`, `removes`, `restores`, `subject`)
tell `upload` how intents depend on each other; a refused edit refuses later edits of the same `subject`. Rows made on
the device carry a uuid and a negative `nid`, resolved by the server through `byIdOrUuid` inside `requireRow`. Edits
carry `was`, checked by `fieldEdit`. A queued delete gets a tried mark in `queued_rows` the first time it is sent, and
its Undo reads from `undoOfQueued`/`undoSnapshot`, the answer kept in `undo_pins`. Today the eight writes are plain
`waitForServer` mutators with no `apply` or `was`, gated off for rows not yet uploaded, and the merge sheet reads its
counts from the server's preview.

Ruling: matches the intent.

## Claims

Round 1 (grounding), checked at `f30ef757`. Contradicted claims are findings below; the rest hold.

| claim                                                                | artifact      | verdict      | evidence                                                        |
| -------------------------------------------------------------------- | ------------- | ------------ | --------------------------------------------------------------- |
| QueueEntry hooks; upload path                                        | design        | holds        | queue.ts:10-34, 258-306                                         |
| uuid + negative nid; `rowWhere`, `deviceRefs`                        | design        | holds        | queue.ts:489-503                                                |
| server resolves uuids through `*Where` helpers                       | design, tasks | contradicted | require.server.ts:11 `byIdOrUuid` (#P3)                         |
| `fieldEdit` semantics                                                | design        | holds        | was.ts:14-27                                                    |
| eight writes are `waitForServer`, no apply or `was`                  | design        | holds        | area/block/route/topo mutators.ts                               |
| arg schemas `z.object`, merge `values` strict                        | design        | holds        | area/dto.ts:116-129, block/dto.ts:124-143, route/dto.ts:58-78   |
| move skips rows already at the destination                           | design        | holds        | area/move.server.ts:42, block:39, route:47                      |
| topo reorder hashes uuids                                            | design, tasks | contradicted | schema.ts:1326-1336, no uuid (#P1)                              |
| old server strips `topoLines`, queued route moves apply as today     | design        | contradicted | route/dto.ts:60,68 `knownTopoLines` required (#P2)              |
| `topoLinesWasFingerprint` fits the off-block lines                   | design        | contradicted | fingerprint.ts:58-61, one topo only (#P11)                      |
| `removeOnDevice` in `src/lib/powersync/deviceRemoval.ts`             | proposal      | contradicted | src/lib/entities/deviceRemoval.ts:70 (#P4)                      |
| delete rule at queue.ts:291-300; answer pin at 300-303               | design, tasks | contradicted | queue.ts:299-304; undo.ts:23-24 (#P5)                           |
| a source merged elsewhere keeps today's 409                          | design        | contradicted | route/merge.server.ts:30-36 answers 404 (#P6)                   |
| order and topo editor pages carry `uploaded` gates                   | tasks         | contradicted | AreaActions.svelte:160-166, blocks/[id]/+page.svelte:60 (#P7)   |
| `pending` columns, `serverWait`, `applied_writes`, `Subject['what']` | design        | holds        | powersync/schema.ts, serverWait.svelte.ts, schema.ts:2307       |
| preview counts and synced tables                                     | design        | holds        | preview.server.ts:45-63, sync-config.yaml:56-81                 |
| v1 `merge/preview` entry, contract, route, test                      | design, tasks | holds        | v1.ts:208, v1.contract.json:744, remotes.server.test.ts:274-277 |
| no native build outside the team                                     | proposal      | holds        | add-native-app/tasks.md:98 unchecked                            |

## Findings

| #    | raised by                   | file:line                                                           | severity   | claim                                                                                               | status     | reason/evidence                                                                                                                                               |
| ---- | --------------------------- | ------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| #P1  | security, grounding, reader | design.md:46, tasks.md:44                                           | blocker    | topo reorder uses uuids topos do not have                                                           | fixed      | schema.ts:1326-1336; topo ids stay serial, only `blockId` widens (design 1, task 6.1)                                                                         |
| #P2  | grounding, reader           | design.md:55-59, 140-142                                            | blocker    | `knownTopoLines` is required; dropping it breaks rollback                                           | fixed      | route/dto.ts:60,68; web keeps sending it beside `topoLines` (design 2, migration, tasks 2.3-2.5)                                                              |
| #P3  | grounding, reader           | design.md:11, tasks 4.3                                             | blocker    | no server `*Where` helpers                                                                          | fixed      | require.server.ts:11 `byIdOrUuid`                                                                                                                             |
| #P4  | grounding, reader           | proposal.md:65, .openspec.yaml                                      | blocker    | `deviceRemoval.ts` path wrong; x-paths incomplete                                                   | fixed      | src/lib/entities/deviceRemoval.ts:70; x-paths widened                                                                                                         |
| #P5  | grounding                   | design.md:100,108, tasks 5.1                                        | blocker    | wrong queue.ts line refs for the delete rule and the pin                                            | fixed      | queue.ts:299-304; undo.ts:23-24                                                                                                                               |
| #P6  | grounding                   | design.md:95                                                        | blocker    | a merged source answers 404, not 409                                                                | fixed      | route/merge.server.ts:30-36; design 5                                                                                                                         |
| #P7  | grounding, reader           | tasks.md:46 (6.3)                                                   | blocker    | the gates are not on the order or topo editor pages                                                 | fixed      | AreaActions.svelte:160-166; `toposWaiting` stays (design 8, task 6.3)                                                                                         |
| #P8  | security                    | design.md:93-95, tasks 7.1                                          | major      | the merge applied branch has no stated gate and may run the privileged repoint                      | fixed      | design 5, task 7.2 with tests                                                                                                                                 |
| #P9  | grounding, reader           | design.md:97-108, tasks 5.2                                         | major      | offline Undo has no `previous` or slot order; route move lines not restorable                       | fixed      | moves.ts:28-52, writeResult.ts; design 4 and 6 use `undoOfQueued`/`undoSnapshot` and `removed_rows`                                                           |
| #P10 | grounding, reader           | design.md:129-131, tasks 7.2                                        | major      | a `FOREIGN_KEYS`-derived device repoint loses dedupe and cannot be imported on the device           | fixed      | repoint.server.ts:99-111; per-kind repoint plus parity test (design 4, task 7.3)                                                                              |
| #P11 | grounding                   | design.md:55-58, tasks 2.2                                          | major      | `topoLinesWasFingerprint` misorders lines across topos                                              | fixed      | fingerprint.ts:58-61; new `offBlockLinesFingerprint` (design 2, task 2.2)                                                                                     |
| #P12 | reader                      | design.md:76-78, tasks 4.5                                          | major      | the device move skips route area chains and area type                                               | fixed      | route/move.server.ts:60, area/move.server.ts:54, sql.ts:31; design 4                                                                                          |
| #P13 | reader                      | design.md:120-121, block-order spec                                 | major      | block-order `was` captured at open refuses blocks the page showed                                   | fixed      | order/+page.svelte:88-99; captured at save (design 1, spec, task 6.3)                                                                                         |
| #P14 | reader                      | design.md:84-85                                                     | major      | `awaitsServer` holds a moved row's form online while the move is queued                             | fixed      | db.svelte.ts:433-436, 636-650; `watchQueued` collects places (design 3, task 4.1)                                                                             |
| #P15 | grounding, reader           | tasks 4.5, 6.2, 7.3                                                 | apply-note | `queueable.contract.json` needs the new shapes                                                      | apply-note | task 4.5 note; 6.2 and 7.3 name the file                                                                                                                      |
| #P16 | grounding                   | tasks 3.4                                                           | apply-note | the grep check finds nothing either way                                                             | fixed      | verification reworded                                                                                                                                         |
| #P17 | grounding                   | design.md:64                                                        | apply-note | places keyed by id miss uuid vs serial                                                              | apply-note | task 4.1 note                                                                                                                                                 |
| #P18 | grounding, reader           | design.md decision headings                                         | apply-note | decision numbers point to a file outside the change                                                 | fixed      | references removed                                                                                                                                            |
| #P19 | reader                      | tasks 6.4                                                           | apply-note | `topos_` is a second prefix                                                                         | fixed      | `topo_orderChanged`                                                                                                                                           |
| #P20 | reader                      | tasks 2.2                                                           | apply-note | `linesOffBlock` already exists                                                                      | fixed      | task 2.3 reuses it                                                                                                                                            |
| #P21 | reader                      | offline-writes spec:80, design.md:74                                | apply-note | reorder mark on the owner in the spec, on the rows in the design                                    | fixed      | design 4 marks the owner                                                                                                                                      |
| #P22 | reader                      | merges spec:76-79                                                   | apply-note | a chained merge breaks "applies once"                                                               | fixed      | spec and design 5 accept the survivor's `mergedInto`                                                                                                          |
| #P23 | reader                      | design.md:26                                                        | nit        | "the tried mark" undefined                                                                          | fixed      | defined in Context                                                                                                                                            |
| #P24 | reader                      | design.md:59-62, block-order spec:20-21, topo-order spec, tasks 6.3 | major      | the reorder `was` hashes the new order, so every changing save is refused                           | fixed      | order/+page.svelte:90-110; `was` is the stored order before the arrangement (design 1, both specs, task 6.3 with a unit test)                                 |
| #P25 | grounding, security, reader | design.md:138-143, tasks 7.2, merges spec                           | major      | the applied branch loads the survivor live, so the survivor-merged-on resend answers not found      | apply-note | route/merge.server.ts:30-41, repoint.server.ts:208-211; sits on #P8's fix and is implementation-level (convergence stop); task 7.2 note, its red test pins it |
| #P26 | grounding                   | design.md decision 2, tasks 2.3                                     | apply-note | `linesOffBlock` is a condition, not rows                                                            | apply-note | route/move.server.ts:15-25; task 2.3 note                                                                                                                     |
| #P27 | reader                      | design.md:110-118, tasks 7.3                                        | apply-note | the device merge repoint omits tag, first-ascensionist and shared synced tables                     | apply-note | route/merge.server.ts:90-91, repoint.server.ts:97-107; task 7.3 note                                                                                          |
| #P28 | reader                      | design.md:153-154, tasks 5.1                                        | apply-note | a move is delivered before the skip rule; no `undoes` hook                                          | apply-note | queue.ts:244-254, 277; task 5.1 note                                                                                                                          |
| #P29 | reader                      | design.md:106-107                                                   | apply-note | `refreshDeviceAreaType` already exists                                                              | apply-note | deviceRemoval.ts:7; task 4.5 note                                                                                                                             |
| #P30 | reader                      | design.md:44                                                        | nit        | the non-goal says the gates do not change, but decisions 1, 2, 5 add checks                         | fixed      | "permission gates"                                                                                                                                            |
| #P31 | reader                      | design.md:59-63, block-order spec:20-21, :30, tasks 6.3             | major      | `was` taken at save misses a reorder that synced in after the first drag, so the save overwrites it | fixed      | order/+page.svelte:90-99, 173, 177 keep the staged order over a synced reorder; AGENTS.md: capture at the first edit                                          |
| #P32 | grounding                   | design.md decision 1, tasks 6.1                                     | apply-note | server topo order has no `id` tie-break                                                             | apply-note | topo/edit.server.ts:183-194, schema.ts:1335; task 6.1 note                                                                                                    |
| #P33 | reader                      | design.md:59-65, tasks 6.3                                          | major      | after an online refusal the page keeps a stale base, so every later save is refused                 | apply-note | write.ts:111-128, order/+page.svelte:43, 173-177; spec refusal scenarios already require the current order; task 6.3 note (convergence stop)                  |
