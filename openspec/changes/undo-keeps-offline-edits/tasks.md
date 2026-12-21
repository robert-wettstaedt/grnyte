# Tasks

"Shared tests" means `npx vitest run` in `packages/shared`; "web tests" means
`npx vitest run --project server src/lib/sync/powersync/queue` in `apps/web`. Every new test is seen red first. A group is one
commit.

## 1. A refusal is final at once (#1375)

Remove first: the skip for `cause === id` in `end`, and the `mark` calls that follow a stored outcome in `sendCreate`, `sendEdit` and `refuse`. They go in the same edit as 1.2, which replaces them.

Test first, one at a time: the refused edit of 1.2, then its other cases in their order.

- [x] 1.1 Move the `Proxy` whose `complete()` throws from `queue.refused.server.test.ts` to `queue.harness.ts` as `closing(db)` (modify). Verify the shared tests pass unchanged.
- [x] 1.2 Store an outcome and its marks in one transaction in `end`, mark the refused write's own id, pass the rows from `sendCreate`, `sendEdit` and `refuse`, and end a write that is marked at the start of `upload` (`queue.ts`, modify). Verify new cases in `queue.refused.server.test.ts`: with `closing(db)`, a refused edit, a place, a plain write, and a restore sent as a create each keep their message with no `cause` and are sent once; settled before the retry, no outcome comes back; with a second edit queued before the refusal and a corrected third one queued after it, the retry refuses the second under the first and sends the third.
  - Apply note: `sendDropped` comes in group 2, so in this commit an ended restore still runs `sendDroppedUnder` with its own id as `cause`.
- [x] 1.3 Cover the state of the current build in the same file (modify): write the subject's `refused` row and the outcome by hand, as that build leaves them, and upload the intent again. Verify the message stays and nothing is sent.

## 2. An Undo sends what was dropped (#1376)

Before the first web test, check that `@grnyte/shared` resolves to this worktree's `packages/shared`, or the web runs prove nothing.

Remove first: `sendDroppedUnder` with its `refusedBy` map, in the same edit as 2.2, and `removedLater` with 2.3, which replace them.

Test first, one at a time: 2.1's case, then create, edit, delete, Undo of 2.2, then the rest in their order. The cases look at what is sent and at the outcomes, never into `dropped_writes`; only the sweep of 2.6 has no other trace.

- [x] 2.1 Add `dropped_writes` to `powersync/localTables.ts` and store the intents of design 1 there (`queue.ts`, modify). Verify a case in `queue.devicerows.server.test.ts`: a child made, deleted and restored before its parent is deleted sends nothing. Today its create goes out.
- [x] 2.2 Replace `sendDroppedUnder` with `sendDropped` and give `upload` its `behind` (`queue.ts`, modify). Verify new cases in `queue.devicerows.server.test.ts`: create, edit, delete, upload, restore, upload sends the create then the edit; two edits keep their order, also with a second delete and Undo between them; a child deleted and restored inside the group sends its create and its restore, not its delete. In `queue.refused.server.test.ts`, a create sent again is told under its own write id, no longer its row's uuid (existing case, modify).
  - Apply note: a kept topo-line save or move can meet a refusal made later on the same photo or place, and is then refused unsent under it, with its notice. Do not add a rule for it.
- [x] 2.3 Add the `changes` hook to `QueueEntry`, give it in `moveEntry`, `mergeEntry`, `blockReorderQueue` and `topoLinesQueue`, and ask it in `droppable`, also for a restore (`queue.ts`, `subject.ts`, and the web's block and topo `write/queue.ts`, modify). Verify cases with the real entries in `queue.deletes.server.test.ts`: a new and an uploaded block moved together, the new one deleted, sends the create, the move and the delete; a new sector with a new block, dropped and undone, then the block moved together with an uploaded one and the sector deleted, sends all; a new block moved alone out of a new sector that is then deleted, likewise; a reorder and a line save that name an uploaded row, likewise; a merge of one new route into another that is then deleted sends all; a new route moved alone and then deleted is still dropped.
- [x] 2.4 Cover a refused and an interrupted Undo in `queue.devicerows.server.test.ts` (modify; fix `queue.ts` where a case is red). Verify: a refused create refuses its edits under one `cause`; a child refused before a send with no answer keeps its own child under its `cause` on the retry, and no kept write that was answered is sent twice (the root's create goes again under its first write id); a root marked `refused` under the restore's id by hand, with its outcome and with kept writes left, refuses all of them under it and sends nothing.
- [x] 2.5 Take over the drops of the current build as design 6 says (`queue.ts`, modify). Verify: `dropped` rows written by hand without `dropped_writes` are sent parents first, also when the first child gets no answer.
  - Apply note: today's code passes this, so see it red with the take-over statement removed.
- [x] 2.6 Sweep `dropped_writes` with its root (`queue.ts`, modify). Verify a case: more than a day after the drop, an upload with an empty queue leaves neither.
- [x] 2.7 Cover the real entries in `apps/web/src/lib/sync/powersync/queue/ops/queue.deletes.server.test.ts` (modify): a route edited, moved, favorited and given a topo line, then deleted, dropped and undone; and a sector with three blocks of which one was deleted first. Verify the names and order of what is sent, and that `undoSnapshot` of the dropped move answers its fallback at once.
- [x] 2.8 Update **intent** and **refusal** in `CONTEXT.md` and the comments on `queued_rows` and `refused` (modify). Verify the text names `dropped_writes`, says that a refused write is never sent again, and says that nothing is dropped while a move, merge, reorder or line save changed another row.

- [x] 2.9 Keep the refusal of an Undo that a form already showed while the row's kept writes go down with it (`settleShown` in `queue.ts`, called by `apps/web/src/lib/sync/write/write.ts`, modify). Found by the drive of 3.3: the waiting Undo cleared the answer first, so the edit's notice had no reason. Verify cases in `queue.devicerows.server.test.ts`: read at once and after the upload, the refusal stays with its edits; with no edits it is forgotten.

- [x] 2.10 Send the Undo of a child whose dropped parent stays deleted, with what the child carried (`regroup` in `queue.ts`, modify). Found by code review: it was kept under the parent, so nothing was sent and no notice came. Verify cases in `queue.devicerows.server.test.ts`: undone alone before and after the upload, the parent undone later, the child deleted again, and both undone.

- [x] 2.11 Do not keep that Undo while a write queued before the parent's Undo changes another row through the group (`groupOf` in `queue.ts`, modify). Found by code review: a move into the undone block was sent after the move back. Verify cases in `queue.devicerows.server.test.ts`: a move through the child and through a row under it, and one that stays in the group or comes after both Undos, which still goes out with them.

- [x] 2.12 Ask `droppable` about the kept writes of a row too when it is undone and deleted again (`queue.ts`, modify). Found by code review: a child undone and moved out was dropped with it, without a notice. Verify a case in `queue.devicerows.server.test.ts`.

## 3. Verification sweep

- [x] 3.1 Over the touched paths: `npx prettier --write`, `npx eslint`, the shared tests, the web `server` and `browser` projects, both typechecks, `npm run lint:unused`, `lint:duplication`, `lint:health`. Verify all clean.
- [x] 3.2 Run the shared mutation tests over `queue/queue.ts`. Verify each survivor in a changed line is killed or listed under this task.
  - `sendDropped`: all rows taken for old ones, or all of them passed as `behind`. The order by `tx` already has parents first, and `behind` is only asked for a write that undoes this one, so nothing differs.
  - `upload`: an extra mark for a refused write that creates no row. No row has that id.
  - `upload`: the `undoes` check of a place, the write's own id left in `later`, and the answer of a restore that is not sent. Older rules on moved lines; the web's move cases cover the first.
  - `droppable`: `every` for `some` over the rows a write needs. The web's cases with the real entries cover it.
- [x] 3.3 Drive at 375x667 and 1280x800: offline, add a route, rename it and delete it; go online, wait until nothing is queued, tap Undo. Verify in the database that the route exists once with the new name, and that no notice shows. Repeat with the route's block deleted on the server first, and verify one notice that counts the rename.

## Discovered

- [ ] [later] #1380 A refused create saved again while a write that needs it is still held behind another one: that write is refused with a notice of its own instead of being queued again with its group. Read, not reproduced.
- [ ] [later] #1379 `undoSnapshot` reads the answer and then the mark in two queries. When the upload finishes between them, both are empty, and the Undo of a write that was sent restores as if it never was. Forced on the code before this change too; it makes `undo.server.test.ts` fail now and then on a busy machine. One query for both closes it.
- [ ] [later] #1378 After an Undo that sent a dropped row again, the app opens `/routes/undefined` (areas and blocks alike): the restore's answer is the create's, with `id`, and the redirect in the entity's `writes.ts` reads `routeId`. The row is saved. Seen in the drive; the code before this change sends the same create.
