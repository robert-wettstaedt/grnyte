# Design

## Context

See `proposal.md` for why. All code is in `packages/shared/src/queue/queue.ts` unless named. CONTEXT.md defines **intent**,
**queued write**, **refusal**, **write id** and **device id**. An **entry** (`QueueEntry`) is what one mutator gives the queue;
its hooks say which rows an intent creates, edits, needs, deletes or restores.

How it works today:

- `createUploader` takes one upload transaction at a time, runs `upload` on its intent, and then calls `tx.complete()`,
  which removes the transaction from PowerSync's `ps_crud`. A throw, or an app that closes, before `complete()` makes the
  same intent run again.
- `queued_rows` is a local-only table with two kinds of ids: a device row's uuid, with what was decided about it (`sent`,
  `dropped`, `refused`), and an edit subject or place (`routes:<id>`), marked `refused`. `root` groups the rows that share a
  fate. A few unsent deletes and moves are also marked `sent` under their write id once tried.
- **Dropping.** When the last thing queued for a new row deletes it, `upload` marks the row `dropped` instead of sending its
  create. A create under it is marked `dropped` with the same `root`. Any other intent that names it ends with
  `return false`: `complete()` then removes it, and nothing holds its args any more (#1376).
- **Undo.** The restore of a dropped row goes out as that row's create, under the restore's write id.
  `sendDroppedUnder` then sends the creates with that `root`. It keeps which of them were refused in a `Map` in memory, so a
  retry has forgotten (#1376).
- **Refusing.** `deliver` stores the outcome in `write_outcomes`, and its caller marks the row or subject `refused` in a second
  statement, with the refused write's own id as `root`. On a retry the write finds that mark, takes it for an earlier
  refusal, and overwrites its outcome with itself as `cause` and no message. `db.svelte.ts` hides such a row (#1375).

Two facts were checked with a throwaway test on the current code: the two reproductions of #1376 (the lost edit, and the
deleted block that comes back), and that a local-only table reads back in insertion order when `created_at` ties.

Reads, writes, remote functions: none change kind. Synced schema: unchanged. One device-only table is added, no backfill.

## Goals / Non-Goals

**Goals:** the "Done when" lists of #1376 and #1375; writes and drops already on a device keep working.

**Non-Goals:** see the proposal.

## Decisions

### 1. Dropped writes keep their args in `dropped_writes`

A new local-only table in `powersync/localTables.ts`, keyed by the intent's write id:

| Column         | Holds                                                          |
| -------------- | -------------------------------------------------------------- |
| `name`, `args` | the intent as it was queued                                    |
| `root`         | the uuid of the dropped row whose Undo sends it                |
| `tx`           | its upload transaction id, which is the order it was queued in |

`upload` stores an intent there and returns without sending it in two cases:

- the intent needs a dropped row (`refersTo`): stored under that row's `root`. A create is also marked `dropped` in
  `queued_rows`, as today;
- the intent deletes or restores a dropped row that is not its own root, so a child of the dropped group: stored under
  `root`. Today such a delete returns and is lost, and such a restore sends the child's create without its parent. So this
  check goes before the branch that sends a restore as a create. The delete or restore of the root itself is the pair the
  drop and the Undo are made of, and is not stored.

A child's restore is stored only while the root's own delete or restore is still queued behind it. With neither queued,
the person undid the child alone, and stored it would never be sent. `regroup` then makes the child a root of its own: the
kept writes that need it move to it, its own create, delete and restore are forgotten, and the restore goes on as the Undo of
a dropped row. The server refuses the create, because the parent is missing, and one notice counts what the child carried.

The child also goes alone when a write queued before the root's restore needs a row of the group and changes a row outside
it. Kept, that write would be sent after a newer one to the same row, such as a move back.

Storing is `insert or replace` by write id, so an intent that runs twice is stored once.

The create of the root itself stays only in `queued_rows`, where `restoreCommentQueue` reads it.

Alternatives rejected:

- Writing the edits into `queued_rows` too. A row there is a decision about a row, and the create's changes to `sent` before
  its answer arrives, so a retried Undo would no longer find what is left to send. A write id in `queued_rows` also tells
  `undoSnapshot` that the write was tried, and the Undo of a dropped move would wait ten minutes for an answer.
- Merging the edits into the create's args. It needs a merge rule per mutator, and moves, favorites and topo lines are not
  part of a create.
- Putting the intents back into `ps_crud`. They would go behind everything queued since, so an edit made after the Undo
  would reach the server before the older one.

### 2. An Undo runs the kept writes through `upload`

`sendDroppedUnder` is replaced by `sendDropped(db, root)`. It runs after the restore of `root`, when the row is no
longer `dropped`. For each write in `dropped_writes` with that `root`, ordered by `tx`, it calls `upload` and then deletes the row.

Going through `upload` gives every existing rule for free:

- a write whose row was refused is refused unsent under that refusal, read from `queued_rows`, so also on a retry;
- a second edit of a refused subject, and a move that shares a refused place, are refused under the first;
- a create is marked tried before it is sent.

A send with no answer throws, as anywhere else. The write is still in `dropped_writes`, so the retry goes on there. The root's
create is sent again under the same write id, and the server answers it with the first result.

The group is sent as it was made. Two rules of `upload` need to know that it runs a kept write, so `upload` takes `behind`,
the kept writes that come after this one:

- **Nothing is dropped again.** With `behind` given, `droppable` is not asked. A child that was deleted inside the group is
  sent and then deleted. Dropping it again would need a second group inside the first, with its own `root`, for a case that is rare.
- **A cancelled pair stays cancelled.** The check whether a later restore or Undo takes a delete or move back reads
  `[...behind, ...queuedIntents]`. The delete or move is skipped, and its restore or Undo goes out and is applied as standing,
  as in the ordinary queue. Sending the delete would be wrong: the server cannot undo a hard delete with the soft restore
  that was queued to cancel it.

A kept create goes out under its own write id. Today it goes out under its row's uuid. The server dedupes both by the
create's uuid.

### 3. A row is not dropped while a move, merge, reorder or line save changes another row with it

One queued write can change several rows: a move of several, a merge, a block reorder, a save of several topo lines. If it
names a dropped row and a row that stays, neither choice is right. Dropping it loses the change to the row that stays, also
without an Undo, which is today's bug. Keeping it for the Undo sends it late, over whatever the person did to that row
since: move new route Q and old route 7 together, move 7 back, delete Q, and the Undo of Q would move 7 again. A move can
also take a new block out of a new sector before the sector is deleted. That block stays, and must not be dropped.

So `droppable` answers no when a queued write names a row of the group and changes any row but the root. The creates, the
write and the delete are then all sent in the order they were made, as already happens when one create was tried. Every kept
write therefore changes one row of its group, or moves the root alone, and a late send cannot touch another row.

- `QueueEntry` gains the optional hook `changes(args)`: the ids of the rows the write changes. Four entries give it: `moveEntry` (the moved rows, not the parent), `mergeEntry` (both rows),
  `blockReorderQueue` (the ordered blocks) and `topoLinesQueue` (the routes). Ids are compared as strings.
- Two more writes can change several rows and need no hook. `topoReorderQueue` renumbers photos, and a block that was never
  uploaded has photos only after a merge, which already stops the drop. A block move's Undo renumbers the area through
  `restoreOrder`, but when it is kept, the move it takes back is skipped, so the server finds the block in place and returns
  before it renumbers.
- The group is the root, the rows in `queued_rows` that are `dropped` under it, and each queued create that needs a row already
  in it. The second part matters after an Undo: the children's creates have left the queue by then.
- A restore of a dropped root asks `droppable` too, where it asks only for a later delete today, so a write queued between an
  Undo and a second delete follows the same rule.
  The writes kept under it count there as well: a child undone and moved out stays, though its parent is deleted again.

This also sends a new sector whose own blocks were reordered or moved before it was deleted, though nothing outside it
changed. Telling that case apart needs the parent of every move, to save a few sends in a rare case.

A new area that took over an uploaded block and is then deleted is now sent with its delete, which deletes that block on the
server too. The device already shows that, and an online delete does the same.

### 4. A refusal and its marks are one step, and the write's own mark ends it

`end`, which stores an outcome, does it in one `writeTransaction` with the marks. For a refusal it marks as `refused`:

- the write id itself, always. This is new, and covers writes that name no row, such as a favorite;
- the rows the caller passes: the create's uuid, or the subjects or places of an edit the server refused. The callers' own
  `mark` calls go. An edit refused unsent behind an earlier one passes none, as today: marking the subject again would raise
  `through` past a corrected edit queued since, and hold it back.

`root` is `cause` when the write was refused with another, else its own id, as today.

`upload` starts with one query: is a row marked `refused` whose `id` or `root` is this write id? If so the write has ended. It
returns `false`, sends nothing and stores nothing. For a restore, `sendDropped` still runs, so a group cut short is finished.

Against the three hazards #1375 names:

- **Shown by a form.** Online, the Undo waits for its answer and shows a refusal itself, before the kept writes are refused.
  `settleShown` leaves that refusal while such writes are in `dropped_writes` or already refused under it, so one notice has the
  reason and the count. The message then shows twice, once as a toast.
- **Dismissed.** `settle` deletes the outcome, not the mark, so the write is neither sent nor stored again.
- **Later edits held by an applied write.** The refused write is never sent a second time, so it cannot be applied later.
- **Corrected edit.** `through`, the last transaction a mark holds back, is written once, in the same step that makes the
  refusal visible, and no retry raises it. A corrected edit is queued after that, so its transaction is higher.

The marks go when the queue is empty, by the sweep that exists. A write that is still queued keeps its mark.

`refused` is called after that step. A retry does not call it again, so the skip for an outcome whose `cause` is its own id,
from design 8 of the archived `share-upload-queue`, is removed. If the app closes between the step and the call, the callback is
not called for that write. The stored notice still shows it.

An applied write needs no mark: when it is sent again, the server answers with the first result by its write id.

Alternative rejected: sending the write again and trusting the second answer. The issue lists why that is unsafe.

### 5. Cleaning up

The sweep at the end of an empty queue keeps `dropped` rows for a day. After it, `dropped_writes` loses every row whose `root` is
no longer in `queued_rows`. So the kept writes live exactly as long as the row an Undo could bring back, and need no date.

### 6. What the current build left on a device

| On the device                                                    | With the new build                                                                                 |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Queued intents                                                   | sent as before; no name or argument changes                                                        |
| A dropped root with dropped creates under it                     | an Undo sends them all, parents first                                                              |
| Edits already dropped                                            | gone; the device never stored them                                                                 |
| A subject, place or row marked `refused` by a write still queued | its `root` is that write's id, so design 4's query finds it: the outcome stays and nothing is sent |
| A restore refused, its group not handled yet                     | the same query, then `sendDropped` refuses the group                                               |
| A refusal stored, but the app closed before its mark             | sent again once, as today; the two statements were not one step                                    |
| An outcome that already names itself as `cause`                  | stays hidden; it may be one the person dismissed                                                   |

For the second row, `sendDropped` first copies into `dropped_writes` each `dropped` create with this `root` whose args are not
there yet, under its uuid as write id and with no `tx`. Rows without `tx` come first and are ordered by `parentsFirst`, which
stays for this and for `requeueGroup`. The statement carries a comment that it serves drops of builds before this one. It stays,
because a device that never empties its queue can hold them for longer than a release.

PowerSync adds the table when it opens the database, as it did for `undo_pins`. A tab still on the old build shares the open
database: when it uploads, it ignores the table and behaves as today, and its sweep leaves rows that the next sweep removes.
If a page of the old build opens the file after the new one, PowerSync removes the table with its rows. The Undo then sends the
creates only, as today. Every device-only table added so far has this limit.

### 7. Remove first

- The skip for an outcome whose `cause` is its own id, and the separate `mark` calls after a stored refusal: design 4 replaces
  both.
- `sendDroppedUnder` and its in-memory `refusedBy`: design 2 replaces them with the rules `upload` has.

- `removedLater`: design 3 asks `droppable` instead.

`parentsFirst` stays, for `requeueGroup` and design 6. Nothing else in the touched code is unused.

### 8. Where the tests look

| Seam                                                                               | Catches                                        | Misses                           |
| ---------------------------------------------------------------------------------- | ---------------------------------------------- | -------------------------------- |
| `enqueue` and `createUploader` on a real SQLite file, stubbed sender, test entries | marks, order, retries, one send per write      | what a real entry's hooks answer |
| the same with the web's `queueable`                                                | that each real write names its row and is kept | the server's answer              |
| a drive on the running app                                                         | the server's end state and the notice          | the exact moment of a close      |

An app that closes is a database whose `complete()` throws: the `Proxy` in `queue.refused.server.test.ts`, moved to
`queue.harness.ts`. A connection that drops is a send with no answer.

## Risks / Trade-offs

- [A person dismisses a refused Undo after the app closed in the middle of its group] → The rest of the group is refused on
  the next start and shows as its own notice. It tells of writes the person has not been told about, as a write behind a
  settled create does today.
- [A child deleted before its parent is on the server for a moment after the Undo, and may show in the feed] → Accepted: it is
  what the device already does when one child was tried, and leaving it out needs groups inside groups.
- [A person saves a refused create again before the retry has handled what needs it] → Those writes are refused with a notice
  each. The ordinary queue does the same, so its fix belongs there (Discovered).
- [More new rows are sent and then deleted than today] → Only when a move, merge, reorder or line save changed more than the deleted row. The feed may show
  such a row for a moment.
- [A new route is moved onto a new block and off it again, then both are deleted and only the route is undone] → The first move
  is refused, because its block is deleted, and the second with it. The person gets a notice.
- [A new block is moved alone out of a new sector, then both are deleted, the block first, and only the block is undone] → Its
  create names the deleted sector and is refused, and the move with it. The same happens to a route deleted after its new block
  was merged into another. The person gets a notice, as today.
- [`upload` and `sendDropped` call each other] → Nothing in a group is dropped again, so a nested call finds no group.
- [A native notification is missed when the app closes between storing and the callback] → The notice in the app stays.
- [The marks per refused write grow `queued_rows`] → One row per refusal, removed when the queue is empty.
