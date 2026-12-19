# Design

## Context

See proposal.md for why. The queue from `offline-creates-deletes` (archived 2026-12-19) is the base:

- A queueable mutator has a `QueueEntry` (`src/lib/powersync/queue.ts:10-34`): `apply` writes the optimistic rows in the
  intent's transaction, and the hooks `creates`, `refersTo`, `removes`, `restores` and `subject` tell the uploader how
  the intent depends on others (`upload`, `queue.ts:258-306`).
- Rows made on the device carry a uuid and a negative `nid`; args name rows by number or uuid (`rowWhere`, `deviceRefs`,
  `queue.ts:489-503`). The server resolves either through `byIdOrUuid` (`src/lib/remote/require.server.ts:11`) inside
  `requireRow`. Topos have no uuid: they are only created online, with their photo.
- An edit carries `was`; the server's `fieldEdit` (`src/lib/forms/was.ts:14-27`) writes when stored = `was`, treats
  stored = new as done, and refuses anything else.
- The tried mark: a queued delete is recorded in `queued_rows` under its write id the first time it is sent
  (`queue.ts:299-304`). A delete without that mark and with a later restore is skipped; a delete with it is sent again.
- A queued write resolves without the server's data (`src/lib/sync/writeResult.ts`). A queued delete's Undo gets its row
  from `undoOfQueued`, and `undoSnapshot` (`src/lib/powersync/undo.ts:9-20`) returns that device snapshot until the
  answer arrives, then the answer's data; `pinAnswer` (`undo.ts:23-24`) keeps the answer in `undo_pins` while the toast
  is open.
- `awaitsServer` (`src/lib/powersync/db.svelte.ts:433-436`) holds the edit form of an online `pending` row unless a
  queued intent's `subject` or `creates` names it (`watchQueued`, `db.svelte.ts:636-650`).

The eight writes this change queues are all `defineMutator(schema, waitForServer)` today, with no `apply` and no `was`
(`area/mutators.ts:23`, `block/mutators.ts:23`, `route/mutators.ts:13`, `topo/mutators.ts:13`). Their top-level arg
schemas are `z.object`, so unknown keys are stripped; merge `values` are strict, and route move and merge require
`knownTopoLines` (`route/dto.ts:60,68`).

All reads stay as they are: live from the device's synced streams. All eight writes stay mutators on
`/api/sync/mutate`. The `mergePreview` remote function stays for one more release and is no longer called by the web.

## Goals / Non-Goals

**Goals:**

- Reuse the `QueueEntry` hooks, the tried mark, `undoOfQueued` and the refusal groups; add only what several rows per
  intent need.
- One fingerprint function (`src/lib/forms/fingerprint.ts`) under every order and line guard.
- The device's optimistic result matches what the server will write for every synced column, so the server's copy
  replaces it without a jump. A parity test per write runs the handler and the device `apply` on one fixture.

**Non-Goals:**

- No change to the privileged repoint of a merge (`merge/repoint.server.ts`) or to the permission gates before it.
- No schema change.

## Decisions

### 1. `was` per write, optional

Each arg schema widens with an optional `was`. Area, block and route ids widen to number or uuid, as #1242 did for
edits; topo ids stay numbers and only a topo reorder's `blockId` widens.

- Move: `was` maps each named row to its parent as the device showed it. The handler, after its existing gates, skips a
  row already under the destination (today's skip), and refuses with a new `*_movedFirst` message when a row's stored
  parent is neither `was` nor the destination.
- Merge: `was` holds the survivor's stored value of each field in `values`, checked with `fieldEdit` after `lockPair`.
  The pin rule (400 when it belongs to neither block) is unchanged.
- Block reorder: `was` is `fingerprint` of a base order the page keeps through a pure function in `block/order.ts`: the block uuids in the device's stored order
  (`blocks.data`) at the first drag or sort, when `staged` stops being null. After that the page changes the base only
  as it changes the shown list (`areas/[id]/blocks/order/+page.svelte:88-110`): a block that arrives joins the base in
  its stored slot, a block that leaves drops out, and a reorder synced in does not touch it. So a block that arrived
  while the page was open saves, and a reorder made meanwhile by someone else refuses. Taken at save, the stored order
  would already hold that other reorder and the save would overwrite it; hashing the shown list would hash the new
  order and refuse every save that changes one.
- Topo reorder: `was` is `fingerprint` of the topo ids in the device's stored order just before the drop.
- Both reorders read the stored live list (`inAreaOrderSql` for blocks, topo order for topos) and refuse with a new
  `blocks_orderChanged` / `topo_orderChanged` message on a mismatch, unless the stored order already equals the
  request (decision 5).

Without `was` every handler behaves as today. Alternatives: required `was` (breaks loaded tabs; AGENTS.md: args only
widen); a version column per row (schema change, and a move's parent check is narrower than "anything changed").

### 2. The topo-line guard names the lines

Route move and route merge accept an optional `topoLines` beside today's required `knownTopoLines`. `topoLines` is a
new `offBlockLinesFingerprint` in `topo/fingerprint.ts`: `fingerprint` over the lines sorted by topo id, route uuid and
path. `topoLinesWasFingerprint` is not reused: it serves one topo and sorts by route only, so lines of one route on two
topos would hash by row order. The server hashes the rows `linesOffBlock` (`route/move.server.ts:15`) already returns,
the device the same lines from synced `topo_routes`, with the query the merge preview uses (decision 7). When
`topoLines` is present the server checks it and ignores the count; the existing `routes_moveTopoLinesChanged` /
`merges_topoLinesChanged` messages refuse a mismatch.

The web keeps sending `knownTopoLines` as well, so a rollback to today's server still validates every queued route move
and merge. It may stop only once the server that reads `topoLines` is the oldest a client can reach, and native builds
keep it until `app_versions.required` passes the last build sending it.

### 3. Several places per intent

`subject` names one key, which a move of five blocks cannot. A new optional hook `places(args): string[]` names
`subjectKey(table, id) + ':place'` for every row the write moves, merges or orders, its destination, and for a reorder
the area or block whose list it orders. `sendEdit` widens to a set: an intent is refused unsent when any of its places
was refused through a transaction at or before it (today's `through` rule), and a refused intent marks all of them.
Edits keep their own `subject` (`routes:<id>`), so a rename never shares a key with a move. `refersTo` still names
every device uuid in the args, so a refused or dropped create takes the move, merge or reorder with it.

`watchQueued` also collects each place's row key (`subjectKey(table, id)`), so `awaitsServer` does not hold the edit
form of a row whose move, merge or reorder is still queued.

Alternative: reuse `subject` with an array. Rejected: an edit refusal would then refuse later moves, and the other way.

### 4. Device writes

Each entry's `apply` mirrors its handler on the device and marks `pending` the rows it changes and, for a reorder, the
area or block whose list it orders. Before writing, it reads what Undo needs (decision 6).

- Move: set the parent column (`areas.parent_fk`, `blocks.area_fk`, `routes.block_fk`). A moved block takes the last
  slot and both areas renumber 0..n-1 in `inAreaKeys` order, the same rule as `renumberArea`. The routes under a moved
  area or block, and moved routes, get their `area_fks` / `area_ids` rewritten with the device route create's
  `areaChain` (module-local at `route/queue.ts:175`, exported for this) and `areaIdsOf` (`area/areaIds.ts:5`), mirroring `chainRoutes` and `recomputeAreaChains`; the old
  and new parent areas get their `type` as `refreshAreaType` sets it. A route move copies the off-block `topo_routes`
  rows it deletes into `removed_rows` first, so an Undo before upload can put them back.
- Reorder: renumber `blocks.order` or `topos.order` from the submitted list.
- Merge: an explicit per-kind repoint that mirrors the handler, not one derived from `FOREIGN_KEYS` (a `.server.ts`
  module the device cannot import, and whose generic repoint lacks the handlers' dedupe):
  - Area: patch the survivor; `areas.parent_fk` and `blocks.area_fk` to the survivor, survivor blocks first then the
    source's, renumbered; the parking `geolocations` when the survivor is a sector; `files.area_fk`; route chains and
    `type` as for a move.
  - Block: patch the survivor; keep the chosen pin and remove the other; `routes.block_fk`, `topos.block_fk` and
    `files.block_fk` to the survivor; route chains when the areas differ; renumber the source's area.
  - Route: patch the survivor; delete the source's off-block lines; repoint `topo_routes` by topo, keeping the
    survivor's line where both are drawn on one topo; `ascents.route_fk` and `files.route_fk` to the survivor.
  - Then `removeOnDevice` (`src/lib/entities/deviceRemoval.ts:70`) the childless source, so its row sits in
    `removed_rows` until the server's copy arrives.

`pending` drives the "Not uploaded yet" mark and `serverWait`, so an edit form opened after the write uploaded waits for
the server's copy, as for an edit. On a refusal the server's copy replaces the device rows once the queue drains, as
for any refused write.

The block slot rule lives once in `block/order.ts` as a pure function both `apply` and `move.server.ts` call (AGENTS.md:
read `order.ts` first). The parity test per write (Goals) is what keeps the per-kind merge repoint and the chain
rewrites in step with the handlers. Alternative: no optimistic write; the moved or merged rows would sit in their old
place until upload.

### 5. Applying once

The write id dedupe (`applied_writes`) covers resends within its lifetime. After it, each handler answers applied with
no event and no further write:

- A move whose rows all sit under the destination (already true today).
- A reorder whose stored order equals the request.
- A merge whose source was merged into this survivor, or into what this survivor was merged into since (`merged_into`
  is one hop, `repoint.server.ts:106-107`). This branch runs the same gates as a merge before answering: the source
  loaded through `requireRow` with `canDelete*`, its deleted row included; the survivor through `requireRow` with
  `canEdit*` and the same-region check. It returns before `asPrivileged`, so the repoint never runs on it. A caller
  without those rights gets not found, as for any merge. A source merged into another survivor, or deleted, answers
  today's `*_notFound` (`route/merge.server.ts:30-36`).

### 6. Undo of a move

A move's `apply` reads, before it writes, the `previous` the handler would answer: each row's parent and, for blocks,
each source area's slot order. The move's write returns it through `undoOfQueued`, and `moveWithUndo`
(`GuidebookPicker/moves.ts:14-55`) gets it from `undoSnapshot` exactly as a delete's Undo does: the device snapshot until
the answer arrives, then the answer's `previous`. The inverse moves carry `undoes`: the write id of the move they take
back (optional in the arg schemas, unused by the server).

- A move without the tried mark and with a later intent that `undoes` it is skipped, by the rule at `queue.ts:299-304`
  widened from "a delete with a later restore". The inverse then answers applied, since its rows already sit under its
  destination (decision 5). The inverse's `apply` puts back the topo lines the route move kept in `removed_rows`.
- A move gets the tried mark when it is first sent, as a delete does. Tried and unanswered, Undo spins until the answer.
- Answered: the toast keeps Undo only when the answer says no topo line was removed. Route move's answer gains
  `linesRemoved`; area and block moves never remove one.

The answer stays pinned in `undo_pins` through `pinAnswer` while the toast is open, as a delete's does.

### 7. Merge preview on the device

A device query in `src/lib/entities/merge/` counts what `preview.server.ts` counts (ascents, photos, topos, children,
topo lines removed) from the synced tables, and returns `offBlockLinesFingerprint` for decision 2. `MergeSheet.svelte`
reads it instead of `mergePreview`. A parity test runs both on one fixture while the server preview exists.
`/api/app/v1/merge/preview`, its `V1` entry and its `v1.contract.json` shape are removed.

### 8. Gates and reopen

Move and Merge in `RestructureRows` and the reorder entry in the area menu (`AreaActions.svelte:160-166`) drop
`waiting`. `uploaded(row)` stays on Share, Report and parking. `toposWaiting` (`blocks/[id]/+page.svelte:60`) stays: a
block not uploaded has no topos to reorder. Each entry's `reopen` returns the first moved row's page, the merge source's
page, the area's `/blocks/order` page or the block's `/topos/edit` page, through `entityHref` where the path names an
entity, and `undefined` when that row is no longer on the device. `describe` names the write with a new
`Subject['what']` value per kind (`move`, `merge`, `reorder`).

## Risks / Trade-offs

- [The device renumber or chain rewrite drifts from the server's] → one pure slot function in `block/order.ts`, and the
  per-write parity test over every synced column the handler writes.
- [The per-kind merge repoint misses a synced table the handler later repoints] → the merge parity test compares every
  synced table, so a new repoint in the handler fails it until the device mirrors it.
- [Old tabs keep sending reorders without `was` and still fit stale lists in] → accepted for one release, as today.
- [A refused merge leaves the device without the source until the queue drains] → the server's copy restores it; the
  notice opens the source as soon as it is back.
- [A queued merge repoints other people's ascents on the device] → device-only rows the server's copy replaces; the
  server's repoint keeps its caller-run gates before `asPrivileged`.

## Migration Plan

One deploy; server and web ship together. Loaded tabs send today's args and get today's behaviour. Rollback: the old
server strips `was`, `undoes` and `topoLines` (`z.object`), and the web still sends `knownTopoLines`, so intents queued
by the new web apply as today without the new checks; uuid ids would be refused and shown, as any refused write.

The removed v1 endpoint needs no migration while no native build is outside the team. If one ships first, the endpoint
stays until `app_versions.required` passes it.
