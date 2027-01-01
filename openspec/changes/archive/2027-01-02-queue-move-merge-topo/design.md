# Design

## Context

- The queue (`enqueue`, the drain, refusals, `moveEntry`, `mergeEntry`, `editEntry`) is in
  `packages/shared/src/queue/`. A mutator is queued when its name has an entry in the list the app hands to it:
  `nativeQueueable` in the native app, `queueable` in the PWA.
- `sharedQueueable` (`packages/shared/src/queue/queueable.ts`) holds the 22 entries both apps queue. The PWA's
  `queueable` spreads it and adds 11 entries from `apps/web`: the eight of this change and three topo writes.
- The entries of this change are in `apps/web/src/lib/entities/guidebook/{area,block,route}/write/queue.ts`. Each is a
  few lines over `moveEntry`, `mergeEntry` or `editEntry` (shared already) and a device write in
  `apps/web/src/lib/entities/device/deviceMoves.ts` or `deviceMerges.ts`.
- The two device files are typed with `Transaction` and `AbstractPowerSyncDatabase` from `@powersync/web`, which
  re-exports them from `@powersync/common`, the shared package's dependency. They use no DOM name.
- `packages/shared/src/entities/guidebook/` holds 7 folders, the limit. `packages/shared/src/entities/` holds 5.
- The tests that hold the device's moves and merges to the server's handlers (`deviceMoves.server.test.ts`,
  `deviceMerges.server.test.ts`, `queue.moves.server.test.ts`) need the web server code and stay in `apps/web`.

## Options checked

1. Move the entries and what they call as they are. Taken: it is how the edit, create, delete and restore entries
   became shared, and it leaves one copy of each.
2. Let the native app import from `apps/web`. Ruled out: the app cannot depend on the web package.
3. Write native entries of their own. Ruled out: two copies of an optimistic write drift apart, and the parity tests
   hold only the web copy to the server.

No library is involved: the entries are the app's own code over PowerSync's transaction, already used in shared.

## Decisions

### 1. Where each piece goes

| Piece | From (`apps/web/src/lib/entities/`) | To (`packages/shared/src/entities/`) |
| --- | --- | --- |
| `deviceMoves.ts` (whole file, `moveNames` included) | `device/` | `device/deviceMoves.ts` (new folder) |
| `deviceMerges.ts` (whole file) | `device/` | `device/deviceMerges.ts` |
| `fields.ts` (whole file: `conflicts`, `resolved`, `before`, `stepAfterPick`) | `guidebook/merge/model/` | `device/mergeFields.ts` |
| `destinationOrder`, `reorderedSlots` | `guidebook/block/order/order.ts` | `guidebook/block/order.ts` (new) |
| `moveAreasSchema`, `mergeAreasSchema` | `guidebook/area/model/dto.ts` | `guidebook/area/schema.ts` |
| `blockGeolocationSchema`, `setBlockGeolocationSchema`, `reorderBlocksSchema`, `mergeBlocksSchema`, `moveBlocksSchema` | `guidebook/block/model/dto.ts` | `guidebook/block/schema.ts` |
| `moveRoutesSchema`, `mergeRoutesSchema` | `guidebook/route/model/dto.ts` | `guidebook/route/schema.ts` |
| `areaMoveQueue`, `areaMergeQueue` | `guidebook/area/write/queue.ts` (file deleted) | `guidebook/area/queue.ts` |
| `blockGeolocationQueue`, `blockMoveQueue`, `blockReorderQueue`, `blockMergeQueue` | `guidebook/block/write/queue.ts` (file deleted) | `guidebook/block/queue.ts` |
| `routeMoveQueue`, `routeMergeQueue` | `guidebook/route/write/queue.ts` (file deleted) | `guidebook/route/queue.ts` |

- Every moved name is imported from `@grnyte/shared` by its web users directly, as the create schemas are. No
  re-export from `dto.ts`.
- `fields.ts` moves whole: the merge form of the native app asks with `conflicts` and `stepAfterPick`, and a file
  split in two would leave the rule "empty" in both. It goes to `device/` because `guidebook/` is full.
- `blockGeolocationSchema` moves because `setBlockGeolocationSchema` extends it.
- The web `block/order/order.ts` keeps the Zero orderings, `orderBase` and the constants, and names the shared file
  in one line, because `CONTEXT.md` and `apps/web/AGENTS.md` send readers to it for the slot rules. `moveNames` keeps its
  overloads and its `Reader` type, now over `@powersync/common`.
- Tests follow their code. `order.test.ts`: the `destinationOrder` and `reorderedSlots` cases go to
  `packages/shared/src/entities/guidebook/block/order.test.ts`, `orderBase` stays. `fields.test.ts`: the
  `stepAfterPick` and `merge fields` cases go to `packages/shared/src/entities/device/mergeFields.test.ts`; the
  `mergeArgs` cases test `sides.ts` and stay, in a file renamed to `sides.test.ts`.
- Folder limits: `packages/shared/src/entities/` goes from 5 to 6; the new `device/` holds 3 modules;
  `guidebook/block/` goes from 4 to 5; `area/` and `route/` gain none.
- The web `topo/write/queue.ts` and its three entries stay (issue 2017).

### 2. The lists

- `sharedQueueable` gains the eight entries. `nativeQueueable` spreads it, so the native app queues them with no
  change under `apps/native`.
- The web `queueable.ts` drops its eight lines and their imports and keeps the three topo entries. Its comment
  says what is left.
- `queueable.contract.server.test.ts` holds that the stored shapes cover exactly the names of
  `{ ...queueable, ...nativeQueueable }`. It is the test for the lists: leaving `'areas.move'` out of
  `sharedQueueable` turns it red.

### 3. What the native app does with the new names

- The refusal cards and the kept refusals read `describe`, `text` and `reopen` through the entry, for any name.
  `describeRow` answers the kinds `area`, `sector`, `block` and `route`, which the app words already.
- `openHref` (`apps/native/src/ui/refusals/openHref.ts`) offers "Open" only for the edits and `ascents.create`, so
  the PWA paths these entries answer from `reopen` are never opened in the app.
- No native screen enqueues one of the eight yet.

### 4. Data

- Reads: none added. Writes: no mutator changes; the eight stay mutators queued on the device.
- Schema changes: none.
- State changes a person can see: none. No screen is touched.

## Verification

- Web: the queue tests (`queue.creates`, `queue.edits`, `queue.deletes`, `queue.moves`, `deviceMoves`,
  `deviceMerges`, `rowByUuid`, the contract test), `moves.test.ts` and the merge tests pass with only their imports
  changed.
- Shared and native: type checks and tests pass; the moved test cases pass in shared.
- Device: an uncommitted probe on the debug page of a development build, against a throwaway local stack, in two
  steps, each made in airplane mode and checked in psql after the connection is back:
  1. `blocks.move` of one block into another sector, its args built by `moveNames`: the block is last in that
     sector on the device at once, and `blocks.area_fk` on the server names that sector after.
  2. `blocks.merge` of one block into another in the same sector, both named by uuid, with `was` empty and
     `values` answering each field both sides hold (the survivor's name, `geolocationFrom: 'survivor'`), on a
     source that has a route: the source leaves the device at once, and on the server the source is deleted and its routes name the
     survivor. A block merge, because a route merge also proves `topoLines`, whose builder stays in the web
     (proposal, Non-goals).

  On an iPhone simulator only: the change is JavaScript over the same SQLite on both systems, the queue's way to
  the server is checked on the Android phone by issue 2008, and the phone is short. No native build is made: the
  installed development build loads the change from Metro.

## Size

About 40 changed files without tests, most of them a one-line import.
