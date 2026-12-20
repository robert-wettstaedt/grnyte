# Design

## Context

See proposal.md for why. The rule this change spreads already exists: `$lib/forms/was.ts` (`fieldEdit`, `wasOf`,
`restoreFields`, `restoreList`) and the area, block, route and ascent handlers (`entities/*/save.server.ts`), from
`archive/2026-12-08-offline-guidebook-edits` (its D1, D2, D10). Moves, merges and reorders gained an optional `was` in
`archive/2026-12-19-offline-move-merge-reorder` (its decision 1). What is left:

- Fallback paths for a write without `was`: `area/save.server.ts:125` and `ascent/save.server.ts:127`
  (`was ?? stored`), `block/save.server.ts:143-144` and `route/save.server.ts:186-191` (`known` fingerprints),
  `block/geolocation.server.ts:97` (unconditional write), `topo/edit.server.ts:301` (`known`),
  `merge/pair.server.ts:51,72`, `remote/require.server.ts:61-69` (`movedFirst`), `forms/fingerprint.ts:23`
  (`orderChanged`).
- `regions.update` writes the name with no check (`region/edit.server.ts:127-141`).
- `regions.updateMapLayers` replaces the whole list behind `mapLayersFingerprint` (`region/edit.server.ts:88-125`,
  `map-layers/LayerForm.svelte:61-82`). The duplicate-address check is client only (`LayerForm.svelte:161-177`).
- `topos.saveLines` replaces every visible line of the photo; its `was` hashes the whole set, so a change to any line
  refuses (`topo/edit.server.ts:307-327`), and its erase loop deletes every visible line the payload omits (:355-362).
  No other write depends on that loop: route move and merge delete off-block lines themselves
  (`route/move.server.ts:80`, `route/merge.server.ts:85`).
- Route move and merge carry `knownTopoLines` (a count) beside an optional `topoLines` fingerprint
  (`route/dto.ts:59-93`, `route/move.server.ts:30-47`).
- `topos.delete` is hard and final, not queueable, and 404s when the topo is gone (`topo/edit.server.ts:155-175`).

## Goals / Non-Goals

**Goals:**

- One server path per write: `was` is checked, never skipped.
- Every write that replaces several values names the ones it replaces, so other members' changes to the rest survive.

**Non-Goals:**

- Any change to reads: PowerSync synced streams stay as they are; the region name and map layers are read from the
  membership row as today.
- Remote functions: none change. All writes here stay custom mutators posted to `/api/sync/mutate`.
- Schema: no table or column changes, no backfill.

## Decisions

### 1. "Clash" becomes "conflict" first

The first commit renames the refused-edit sense only: comments, tests, fixtures, `BlockGeolocationField`'s `clash`
prop (to `conflictView`: the field already has a `conflict` prop for the side shown and the other pin), and
`openspec/specs/sync/offline-edits/spec.md`. `fieldEdit` returns `conflicting` (field keys), not `conflicts`:
`conflicts` already names `Conflict[]` locals (`block/save.server.ts:158`), the conflicts store
(`$lib/forms/conflicts.svelte.ts`) and `merge/fields.ts:8` (fields that differ between merge sides). CONTEXT.md gains
"conflict": a refused edit's field, entry, layer or line that someone else changed first. The vacuous
`queryByText(/clashed/)` in `blocks/[id]/topos/edit/page.svelte.test.ts:269` is replaced by an assertion on the real
copy. Collision-sense uses (`GoogleLogo.svelte`, `guidebookApply.ts`, `areas.server.test.ts:68,170`,
`area/save.server.ts:24`, `event.server.test.ts:88`) stay. The commit changes no behaviour; the suites must pass unchanged.

### 2. `was` is required, and every fallback goes

Each schema's `was` loses `z.optional`. Where absence carried meaning it becomes explicit: `blocks.setGeolocation`'s
`was` is `z.nullable(...)` (null: no pin before), as `blocks.update`'s pin already is. `known` leaves
`updateRouteSchema`, `updateBlockSchema`, `regionMapLayersSchema` and `saveTopoLinesSchema`; `knownTopoLines` leaves
the route move and merge schemas and `topoLines` becomes required. The Undo of a route move sends
`offBlockLinesFingerprint([])` where it sent `knownTopoLines: 0` (`GuidebookPicker/moves.ts:57`).

Handlers lose their `was == null` branches: `fieldEdit(stored, next, was)`; `movedFirst`, `orderChanged` and the two
`pair.server.ts` helpers take a defined `was`. Deleted with them: `routeListsFingerprint`, `mapLayersFingerprint`,
`topoLinesFingerprint`, `topoLinesWasFingerprint` (once decision 5 lands), `knownOffBlockLines`'s count branch,
`EditKeys`'s `known` prop, and the messages `routes_listsStale`, `blocks_locationStale`, `regions_mapLayersStale`,
`topos_linesStale` in both locales. `blockGeolocationFingerprint`'s quantisation stays: the pin's `was` compares
through it.


Alternative rejected: optional `was` plus a shared "reload" refusal in each handler.

### 3. Region name

`regions.update` takes `{ id, name, was: z.strictObject({ name }) }`. `updateRegionRow` gates on `canEditRegion` as
today, reads the stored name, then runs `fieldEdit`; a conflict refuses through the `refuse` callback the server
mutator passes (`refuseWithField`, as `areas.update` does) with `[{ at: null, by: null, field: 'name' }]`: region
writes log no event (`edit.server.ts:140`), so the note names no one. A resend (stored equals the new name) writes
nothing.

The name page (`regions/[regionId]/name/+page.svelte`) keeps its `createFormStore` and `seedOnKeyChange` seed and
submits through `wasOf(seed, values, ['name'])`. It uses the conflicts store from `$lib/forms/conflicts.svelte.ts`
directly (`basis`, `note`, `view('name', ...)`) with `ConflictStrip` and the field's conflict note, as
`AreaFormFields` does. `was` is `z.strictObject({ name: z.optional(...) })`, as `updateAreaSchema` types its keys,
since `wasOf` returns `{}` for an unchanged name. The handler reads the name `for update`, so two concurrent renames
cannot both pass `fieldEdit`. `region/mutators.server.ts` passes `refuseWithField` to `updateRegionRow` and
`updateRegionMapLayersRow`; neither gets one today. `editSession` is not used: it is built around a queued subject (`SubjectTable` has no
`regions`), and the region name is never queued or kept as a refusal.

### 4. One map layer per save

Args: `{ id, was: MapLayer | null, layer: MapLayer | null }`, refined so at least one is set. `layer` parses through
`mapLayerSchema` (the form's rules: http(s) WMS with `LAYERS`, https template with the placeholder, name, opacity), so
the server still refuses an address the form would. `was` parses through the permissive stored shape
(`storedMapLayerSchema`, exported for this), so a stored layer the form would refuse can still be edited or removed.

A layer's identity is its `mapLayerKey` (address and parameters); two layers are equal when their canonical form is
equal: the per-layer tuple `mapLayersFingerprint` hashes today, moved into a `sameLayer(a, b)` helper in
`region/settings.ts` so the form and the handler agree. `updateRegionMapLayersRow` checks `canEditRegion` first, as
today, then under `lockRegionSettings` and `writableKey` (unchanged) takes `target`, the stored layer with
`mapLayerKey(was)` (none for an add), and decides:

| Save | `target` | Answer |
|---|---|---|
| remove | none | applied (already gone, by a resend or by someone else) |
| remove | equal to `was` | remove it |
| remove | differs from `was` | conflict |
| add or edit | none, and a stored layer equals `layer` | applied (a resend; an edit that changed the address has no `target` after it applied) |
| edit | equal to `was` | replace it |
| add | none | append |
| edit | none, and no stored layer equals `layer` | conflict, Theirs "removed" |
| edit | differs from `was` and from `layer` | conflict |
| edit | equals `layer` | applied |

After the table, and only for a save it lets through to a write, `layer`'s `mapLayerKey` equal to another stored
layer's refuses `regions_mapLayerDuplicate` on the
address field (`layer.url`, so the form shows it inline). A conflict refuses with field `layer`,
`by: null`. Other layers are copied as stored, template layers included.

`LayerForm.svelte` seeds `was` from the page's stored layer (`seeded[shown]`, null on the add page) and submits
`{ id, was, layer }`; Remove submits `layer: null`. The form keeps its own duplicate check for the inline error, and
drops its `hiddenInvalid` refusal: another stored layer's invalid value is named with a link, but no longer blocks
this layer's save, since the save no longer rewrites it. `seedFollowingRows` keys on `sameLayer`-canonical text of the
stored list in place of `mapLayersFingerprint`. On a
conflict the layer form shows one whole-layer conflict (`ConflictFrame` around the fields, Mine | Theirs): Theirs
reseeds the fields from the stored layer with the same segment, or shows "Removed or address changed" when none
(identity is the address, so another admin's address change reads as a removal; Mine then adds the edited layer back
as its own entry, beside the other admin's, and nothing is lost); picking
Theirs sends nothing, and saving with Mine rebases `was` on the stored layer (or null, which re-adds it). The layer
page URL stays the content hash (`mapLayerSegment`).

### 5. Topo lines per line

Args: `{ topoId, changes: Array<{ routeFk, was: TopoLineValue | null, line: TopoLineValue | null }> }` with
`TopoLineValue = { path, topType }`, `routeFk` a serial or a uuid. `was` is the stored path text and top type the
editor captured at the first edit (the editor already keeps both in its basis: `basisOf`, `storedPath`); null means
the route had no visible line. `line` null erases. `lines`, `known`, `was` (hash), `wasLines` and `touched` leave the
schema: `changes` carries each touched route.

`line.path` keeps `topoLineSchema`'s path pattern; `was.path` is only compared. `saveTopoLinesRow` keeps its gates
(`requireEditableTopo`, routes live on the block for a drawn `line`, `visible()`); an erase naming a route no longer
live is answered as done for that route (its line is already hidden), not refused. Then per change
compares the stored visible line with `was` and `line` by path text and top type: equal to `line` is done (a resend),
equal to `was` is written, anything else is a conflict. All conflicts refuse the save before its first write, with
`lineChanges` naming who changed each conflicting route. Writes upsert or delete only the named routes; the erase-all
loop goes. The update event's old and new topo text are built from the stored lines before and after, as today.

The editor builds `changes` from `touchedFor` (routes drawn, redrawn or erased since capture), the captured basis and
`savedLinesFor`. `restore` lays each refused save's `changes` on the device lines (it already applies `touched` routes
only). `topo/fingerprint.ts`'s `EditorSave`, `keyedByUuid` and `keyedByNid` and the page's refusal parse
(`topos/edit/+page.svelte:175-187`) move to the `changes` shape; the page still rebases after a `lines` conflict. The queue entry (`topo/queue.ts`) applies the same per-route upsert or delete on the device and drops its
erase loop; `refersTo` reads `changes[].routeFk`. The conflict UI (both lines, dashed Theirs) is unchanged.

### 6. Photo delete queues

`'topos.delete'` gets a queue entry when it has no `removal`; with `removal` (a moderator removing someone else's
photo) `deleteTopo` writes direct, as `deleteRoute` does, and stays online only. The entry's `apply` deletes the
`topos` row and its `topo_routes` rows on the device; there is no stash and no Undo, as online. It declares no
`subject`, `removes` or `creates`: the queue (`powersync/queue.ts`) has no rule that drops earlier edits behind a
delete, and none is added. A line save of that topo queued before the delete is sent first, in queue order, and
applies; the delete then removes the photo with its lines. No line save can be queued after it, since the topo has
left the device. If that earlier line save is refused, its refusal stands as any refused edit does, and its review
opens nothing once the photo is gone (the delete is still sent: it has no subject).

Every queueable mutator's stored shapes live in `src/lib/powersync/queueable.contract.json`, checked by
`queueable.contract.server.test.ts`: `topos.delete` gains one, and the reshaped and narrowed shapes (`topos.saveLines`,
`topos.reorder`, `blocks.reorder`, `areas.merge` and `blocks.merge` without `was`, the `knownTopoLines` entries,
`known`) are replaced, in the group that reshapes each.

`deleteTopoRow` answers applied when the topo row no longer exists and no `removal` is given: topo ids are serials,
never reused, so a missing topo was deleted. A missing topo with a `removal` keeps its 404. The page's Delete photo row
works offline for an own photo; the `RemovalChoice` path shows disabled offline with a connection hint.

### 7. Rules and docs

AGENTS.md's queue bullet and CONTEXT.md's intent entry gain topo photo deletes in their lists of queued writes.
AGENTS.md: the fingerprint bullet ("A handler that REPLACES a list…") becomes: a write that sends more than one field,
or one entry of a list, sends `was` (the values it replaces) and the server writes only what `was` names; a whole
value that cannot be split (an order) sends a fingerprint of it as `was`. The `queueable.ts` comment and AGENTS.md's
queue bullet drop "an edit with no `was`" wording where present. CONTEXT.md gains "conflict" (decision 1).

## Risks / Trade-offs

- [Topo per-line saves lose the guard against a line another member drew for a route this save never touched] → by
  design: that line is kept, not overwritten; only touched routes are written.
- [`sameLayer` and the form's seed disagree on a normalised field, so every layer edit conflicts] → one helper used
  by both, with a test that a stored layer round-trips through `toLayerForm` and the schema and still compares equal.
- [Topo `was` path text differs from stored text after re-serialisation] → `was` is the stored text verbatim
  (`storedPath`), as #1241's D2 established; a test saves a line whose stored text the editor would re-serialise
  differently.
- [A photo delete answered applied for an id that never existed] → only without `removal`, and it writes nothing and
  reveals nothing a 404 would not.
- [Renaming `clash` collides with existing `conflicts` names] → `conflicting` for `fieldEdit`'s keys (decision 1).

## Migration Plan

Ship in one release. No data migration. The release is fixed forward, never reverted: once it ships, devices may
hold topo line saves in the new `changes` shape, queued or kept as refusals, and the previous client cannot read them.
