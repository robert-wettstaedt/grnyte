# Proposal

## Why

Moving, merging and reordering guidebook entities is the last guidebook write that still needs a connection (#1243).
A maintainer at the crag can add, edit and delete areas, blocks and routes offline since `offline-creates-deletes`,
but cannot fix where one sits, fold a duplicate into another, or put an area's blocks in walking order.

## What Changes

- Moving areas, blocks and routes, merging two areas, blocks or routes, reordering an area's blocks and reordering a
  block's topos are queued on the device like the other guidebook writes, online and offline. Each shows its result at
  once and is marked until confirmed.
- Each of these writes carries what the person saw: a move the parent of each entity, a merge the survivor's values it
  overwrites, a reorder the whole order. The server refuses it when that changed before it arrives, and treats a write
  that already took effect as applied, so a resent one applies once.
- A refused move, merge or reorder refuses the later moves, merges and reorders of the same entities with it, unsent.
  Plain edits still go.
- Entities made offline and not uploaded yet can be moved, merged and reordered; the writes are refused or dropped with
  their create.
- An entity with a queued move or reorder can be acted on again before it uploads, each write queued behind the last.
- Route move and route merge guard the topo lines they remove by those lines themselves, not by their count, online too.
- The merge confirmation counts what moves on the device, so it works offline. A merge shows at once: the survivor takes
  the source's children, ascents, topos and photos on the device and the source disappears.
- A move's Undo takes the move back without reaching the server while it has not been sent. Once answered, Undo is
  offered only when the move removed nothing: a route move that removed topo lines no longer offers it, online too.
- Online, a block or topo reorder made while someone else changed the list is refused and reopens with the current list,
  where today it is fitted in silently.
- **BREAKING (native only)**: `POST /api/app/v1/merge/preview` and its contract entry are removed. No native build has
  reached testers outside the team (`add-native-app` 8.12), so no installed app calls it.

## Non-goals

- Fractional or relative order keys. Reorders keep integer slots and refuse when the list changed.
- Undo of a merge or a reorder.
- Sharing, reporting, adding photos or a topo and adding parking on an entity not uploaded yet: they keep needing its
  server copy.
- Removing the `mergePreview` remote and `merge/preview.server.ts`: they stay one more release for loaded tabs and go in
  a follow-up.
- Following a merge from a refused write onto the survivor.

## Capabilities

### New Capabilities

- `topo/topo-order`: reordering a block's topos, what a reorder is checked against, and that it applies once.

### Modified Capabilities

- `sync/offline-writes`: moves, merges and reorders become queueable; the offline-move scenario goes; refusal of later
  structure writes with a refused one; acting again on an entity with a queued move or reorder; the not-uploaded gate
  narrows to sharing, reporting and photos or a topo; where a refused move, merge or reorder opens.
- `guidebook/moves`: a move is checked against the parents it was made from; the topo-line guard names the lines; Undo
  while unsent and only for moves that removed nothing.
- `guidebook/merges`: a merge is checked against the survivor values it overwrites and applies once; the confirmation
  counts on the device; the topo-line guard names the lines.
- `guidebook/block-order`: a save that says what it saw is refused when the area's blocks changed; ignoring ids holds
  only for a save that does not.

## Impact

- Entity modules: `src/lib/entities/{area,block,route,topo}/` (`dto.ts`, `mutators.ts`, `queue.ts`, `writes.ts`,
  `move.server.ts`, `merge.server.ts`, `order.server.ts`, `edit.server.ts`), `src/lib/entities/merge/`
  (`preview.server.ts`, `repoint.server.ts`, `fields.ts`), `src/lib/forms/fingerprint.ts`, `src/lib/forms/was.ts`.
- Queue: `src/lib/powersync/` (`queueable.ts`, `queueable.contract.json`, `queue.ts`, `subject.ts`, `undo.ts`,
  `db.svelte.ts`), `src/lib/entities/deviceRemoval.ts`, `src/lib/entities/subject.ts`, `src/lib/sync/write*.ts`,
  `src/lib/state/toast/toast.ts`, `src/lib/remote/require.server.ts`.
- UI: `src/lib/components/GuidebookPicker/` (`MoveSheet`, `MergeSheet`, `RestructureRows`, `moves.ts`),
  `src/lib/components/WriteOutcomes/`, `src/routes/(app)/areas/[id]/blocks/order/+page.svelte`,
  `src/routes/(app)/blocks/[id]/topos/edit/+page.svelte`, the area, block and route action menus.
- Native API: `src/lib/auth/app/v1.ts`, `v1.contract.json`, `src/routes/api/app/v1/merge/preview/+server.ts` (removed).
- Tables written on the device: `areas`, `blocks`, `routes`, `topos`, `topo_routes`, `ascents`, `files`. No schema
  change.
- Mutator args only widen (`was`, `undoes`, uuid ids for areas, blocks and routes, the topo-line fingerprint, all
  optional); the web keeps sending the required `knownTopoLines`, so a rollback still validates queued route moves.
  Loaded tabs keep sending today's args and get today's behaviour. No remote export, route URL or `manifest.id` changes
  for the web.
- Copy: new refusal messages in `messages/en.json` and `messages/de.json`.
