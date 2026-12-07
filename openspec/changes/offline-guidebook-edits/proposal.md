# Proposal

## Why

Guidebook work happens at the crag: a grade is fixed, a description written, a block's position pinned and its topo
lines drawn while standing in front of the rock, where there is often no signal. Today every one of those writes is
refused offline, so the work waits until home, when the details are gone. Ascents, emoji and comments already queue
on the device (`sync/offline-writes`); this change brings guidebook edits under the same rules (#1241).

## What Changes

- In a PowerSync build, editing an area, a block or a route, setting a block's location and saving topo lines are
  kept on the device and sent once online, like an ascent. Their result shows at once on every screen,
  except the route's shown grade and rating, which the server recomputes from all votes, as after an offline ascent.
- An entity with an edit waiting to upload shows "Not uploaded yet" in place of its last-edited time.
- Several edits of one entity made offline upload one by one, in order. Each is checked against the state the one
  before it leaves, so a second edit carries its own change and keeps the first.
- An edit sends only what it changed: each changed field with the value it replaces, and the entries added to or
  removed from the tag and first ascensionist lists. The server writes a field only while it still holds the value the
  edit replaces, so another member's change to a different field or tag survives. This holds online too.
- When someone else changed a field the edit changed, or the block's pin or topo lines it replaces, the edit is refused
  whole, and every later queued edit of that entity is refused with it, unsent, under one notice.
- A refusal notice names the entity and what was refused ("Route Kante: edit not saved"), for edits, ascents and
  comments, and Open fills the form again with the newest offline edit of that entity. An edit form opened after the
  upload but before the server's copy arrives says it is waiting for it.
- Online too, an edit whose field someone else changed is refused once: the form keeps the typed values, names the
  change, and saving again replaces it. Today name, description and grade edits silently overwrite.
- An edit sent again after its write id expired (30 days) answers as applied when its result is already stored. Only
  a field changed back to its old value meanwhile lets such a late resend apply again.
- Topo lines can be drawn offline only on a topo whose photo is on the device; otherwise the editor says the photo is
  not downloaded, as it does today.
- Not queued, unchanged: moves, merges, reorder, creates, deletes and restores of areas, blocks and routes (#1242,
  #1243), parking, topo photos and other media.

## Capabilities

### New Capabilities

- `sync/offline-edits`: guidebook edits kept on the device until sent: which edits queue, that an edit writes only
  what it changed, how edits chain on one entity, how a conflict refuses them, and how a resend applies once.

### Modified Capabilities

- `sync/offline-writes`: the queueable list gains the guidebook edits; the "Not uploaded yet" mark covers an edited
  entity; a refusal notice names its subject.

## Impact

- Entity modules: `src/lib/entities/area/`, `block/`, `route/`, `topo/` (each gains a `queue.ts` entry beside its
  `mutators.ts`, and their update handlers answer an already-applied resend), `$lib/powersync/queueable.ts`,
  `$lib/powersync/queue.ts` (a chain of edits on one entity), `$lib/powersync/db.svelte.ts` (refusal subjects),
  `$lib/components/WriteOutcomes/`.
- Tables: `areas`, `blocks`, `routes`, `geolocations`, `routes_to_tags`, `routes_to_first_ascensionists`,
  `topo_routes` are written optimistically on the device; on the server, no schema change. The PowerSync client
  schema gains a local `pending` column on `areas`, `blocks` and `routes` (`scripts/generate-powersync-schema.ts`).
- Routes: the edit forms of areas, blocks and routes and the topo editor gain `?restore=<id>`, an added query
  parameter on existing URLs; no URL, remote export or `manifest.id` changes. Mutator names stay and args only
  widen (an optional `was`), so already-loaded tabs keep writing as today across the deploy.
- The Zero build gets the changed-fields save (shared forms and handlers) but no queue.

## Non-goals

- Creating, deleting or restoring guidebook entities offline (#1242), and the offline bar's new copy that comes with
  it.
- Moves, merges and reorder (#1243).
- Downloading topo photos ahead of a visit.
- Merging two edits of the same field (text merging, CRDTs) or a conflicts table for review: a same-field clash refuses
  the later edit.
- Moving the remaining forms (region map layers and others) to changed-fields saves and retiring their fingerprints
  (#1245).
- A phone notification for a refusal that arrives in the background (#1155, native app).
