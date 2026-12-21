# Proposal

## Why

Two bugs in the offline queue lose work without telling anyone. This change fixes both, because both come from the
queue not storing enough to finish a step later.

- **#1376.** A person adds a route offline, edits it and deletes it. The device rightly sends none of it. When the person
  then taps Undo, the device shows the edited route, but the server gets only the create, with its first values.
- **#1375.** The server refuses an offline edit. If the app closes before the device has finished that upload step, the
  refusal's message is overwritten on the next start, and its notice disappears.

## What Changes

- **Undo sends everything the row carried.** When the device drops an unsent row, it now also keeps the edits, moves,
  favorites, topo lines, deletes and restores queued on that row or on a row made under it. An Undo sends
  them after the create, in the order they were made.
- **An interrupted Undo goes on where it stopped.** Each kept write goes through the same rules as any queued write, and
  those rules read the device's tables. So a refused group stays under one notice when the Undo is retried.
- **A refused write is final at once.** The refusal and the mark that says "never send this write again" are stored in one
  step. A retry finds the mark and sends nothing, so the message stays, a dismissed refusal stays dismissed, and a
  corrected edit goes out.
- **A child deleted before its parent stays deleted.** Found while planning, same cause as #1376: a block deleted before
  its new sector was deleted too comes back on the server when the sector's delete is undone, though the device does not
  show it. The Undo now sends the block's delete too. The block is therefore on the server for a moment.
- **A row is not dropped when a move, merge, reorder or line save changed another row with it.** Moving a new and an old block together and then
  deleting the new one loses the old block's move today, also without an Undo. Keeping that write for the Undo would send it
  late, over newer changes. So the device sends everything in that case: the create, the write and the delete. The same rule saves a new block that was
  moved out of a new sector before the sector was deleted, which is lost today.
- **A child restored before its parent was deleted waits for the Undo.** Today its create goes out without its parent.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sync/offline-writes`: what an Undo sends after the device decided to send nothing, and what survives an app that closes
  while a refusal is being stored.

## Non-goals

- Saving a refused create again while writes that need it have not been handled yet. Those are then refused with a notice
  each, as in the ordinary queue today. Under Discovered.
- Bringing back edits that the current build already lost, or refusals it already overwrote.
- Any new screen, copy, mutator, argument, or server change.

## Impact

- Shared package: `queue/queue.ts`, and one new table that exists only on the device, `dropped_writes`, in
  `powersync/localTables.ts`. `QueueEntry` gains one optional hook, `changes`, which the shared move and merge entries give.
- Web app: the block reorder and topo line entries give the `changes` hook. The queue tests under `lib/sync/powersync/queue/`
  gain cases.
- No route, URL, remote function, `manifest.id`, mutator name or argument changes. No server schema change, no
  backfill, no i18n keys.
- **Already loaded tabs and queued writes.** Every write queued by the current build is sent as before. What the current
  build dropped and an Undo can still bring back is taken over (design 6). While an old tab does the uploading, it behaves
  as today.
- Native app: no build exists yet. It gets the fix with the shared package.
