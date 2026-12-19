# Proposal

## Why

At the crag a maintainer can edit an area, block or route offline (#1241), but cannot add one, delete one or log
against one they just added, and a climber cannot delete an ascent or save a favorite. The offline bar still says
"Changes won't save", which is no longer true. Whole sectors are mapped where there is no signal, so this is the gap
left in offline guidebook work.

## What Changes

- Creating, deleting and restoring an area, block or route queues on the device, offline too.
  So do deleting an ascent and setting a favorite. Area parkings, merges, moves, block reorder and moderator removal
  stay online.
- Areas, blocks and routes get a device id (a uuid column) that PowerSync syncs as the row id. A create made twice
  applies once. Later writes name a row made offline, and a parent made offline, by that id. An entity made offline
  opens at a page under its device id, which forwards to its numbered URL once it has uploaded.
- An entity made offline can be edited, deleted (with Undo), and gain children, ascents, topo lines and favorites
  before it uploads. Each write is sent after its create.
- Deleting a parent made offline before any of its creates was sent drops the whole offline subtree, and no write of
  it reaches the server. Undo brings it all back.
- A refused create keeps its dependent writes, unchanged, under one notice. Open fills the create's add form with what
  was typed. Saving sends it again under the same device id, followed by the dependents in their original order. When
  the parent is gone, became the other kind, or was merged, the form asks where it belongs. Copy and Discard (with
  Undo) stay available.
- Undo of a delete works whether the delete is still on the device, waiting for its answer, or already answered.
- Actions that are not queued (move, merge, reorder, share, report, photos, topo) show as "Available once it's
  uploaded" on a row whose server copy has not reached the device.
- `/api/sync/mutate` counts requests per verified account (1000 per 15 minutes), not per IP, so a long upload is not
  cut off by the IP budget.
- The offline bar says "You're offline. Changes are saved on this device and upload later."
  It replaces "Changes won't save". It counts what is queued,
  and warns a browser tab that is not installed to come back within a week. The sync pill shows "Uploading {done} of
  {total} changes".
- **BREAKING (native, none built yet):** the PowerSync `id` of areas, blocks and routes becomes the uuid, and the
  serial moves to `nid`. No native build exists, so nothing reads the old shape.

## Non-goals

- Queuing area parkings, merges, moves, block reorder, moderator removal, photo uploads, or anything not listed above.
- Adding `ascents.restore`: an ascent delete keeps its online confirm dialog, with no Undo.
- Making a delete soft that is hard online. Hard and soft delete keep their 15-minute rule.
- Making the actions that are not queued accept device ids, so they work as soon as the row's own create is answered.
  They wait for the row's server copy instead. A possible follow-up if that wait bothers people after big uploads.
- Following a merge on a refused create (`merged_into`). The person picks the parent instead.
- A native media upload queue. This change only keeps the PowerSync queue free of media, for when one is built.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sync/offline-writes`: adds offline creates, deletes and restores of areas, blocks and routes, ascent deletes and
  favorites. Rows made offline can be edited, deleted and built on. Subtree drop, the reopened add form for a refused
  create, and actions that wait for the server copy are added.
- `sync/write-path`: the write route counts requests per verified account.
- `sync/mutations`: creates, deletes and favorite taps kept on the device no longer wait for the server, and a kept
  delete offers Undo at once; its offline and token examples move from a favorite to a write that is not queued.
- `sync/shell`: the offline bar's copy, its count and install warning, and upload progress in the sync pill.

## Impact

- **Tables:** `areas`, `blocks`, `routes` gain `uuid` (backfilled, unique). A new `retired_uuids` table keeps the
  uuid of a hard-deleted row from being given to another. `favorites` is unchanged. PowerSync sync
  config: areas, blocks and routes sync `uuid AS id, id AS nid`, as ascents do.
- **Entity modules:** `area`, `block`, `route` (dto, mutators, `*.server.ts` create/delete/restore, new queue
  entries), `ascent` (delete queue), `favorite` (queue entry, wider `entityId`), `topo` (route fk by device id),
  `entities/href`.
- **Sync:** `$lib/powersync/queue.ts` (subtree drop, requeue of a refused group, keeping a delete's answer for Undo,
  the edit-of-refused-row bug at `queue.ts:224`), `queueable.ts` and its contract, `sync/server/syncMutate.server.ts`.
- **Server:** `lib/hooks/rate-limit.server.ts`, the `/api/sync/mutate` route and its handler (`sync/server/`).
- **Routes:** `/areas/[id]`, `/blocks/[id]`, `/routes/[id]`, their edit and add-child pages and
  `/routes/[id]/ascents/add` accept a device id. New parentless `/blocks/add` and `/routes/add` serve a reopened
  refusal. Numbered URLs keep working. No existing URL changes. A device-id URL is new, so open tabs are not affected.
- **UI:** `StatusBar`, `StatusPill`, `WriteOutcomes`, `ReviewLine`, `Form`, the add forms, the delete Undo toast, the
  not-uploaded badge (shared), `GuidebookPicker`/`MovePanel` reused as the parent picker. New keys in
  `messages/en.json` and `messages/de.json`.
- **Contracts:** the args of `areas.create|delete|restore`, `blocks.*`, `routes.*`, `ascents.delete` and
  `favorites.set` widen (number or device id), and stay accepted for as long as a device may hold an intent. No
  remote export moves, and `manifest.id` is unchanged.
- **Open tabs across the deploy:** an old tab keeps sending numbered ids, which still validate. An old PowerSync tab
  holds a local database keyed by the serial id. PowerSync rebuilds the three tables on the new sync config, and a
  queued edit naming a serial still resolves on the server.
