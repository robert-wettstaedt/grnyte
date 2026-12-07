# Design

## Context

See proposal.md for why. The device queue (`$lib/powersync/queue.ts`, `queueable.ts`) already carries ascents,
emoji, comments and read marks: a `QueueEntry` writes the optimistic rows in the intent's transaction, `uploadData`
sends intents in order to `/api/sync/mutate`, write ids dedupe a resend for 30 days (`applied_writes`), and a refusal
is kept in `write_outcomes` and shown by `WriteOutcomes.svelte` until dismissed. Refusals cascade only through rows
made on the device (`queued_rows`, keyed by device uuid).

The five writes in scope, as they are today (all asCaller, all through `requireRow`/`requireRowForm` gates):

| Mutator | Handler | Writes | Stale check today |
|---|---|---|---|
| `areas.update` | `area/save.server.ts` `updateAreaRow` | name, description | none |
| `blocks.update` | `block/save.server.ts` `updateBlockRow` | name, description, pin (attach, move or remove a `geolocations` row) | `known` = pin fingerprint |
| `blocks.setLocation` | `block/pin.server.ts` `setBlockLocationRow` | pin | none |
| `routes.update` | `route/save.server.ts` `updateRouteRow` | name, description, grade, rating, FA year; replaces `routes_to_tags` and `routes_to_first_ascensionists` | `known` = tags and FA fingerprint |
| `topos.saveLines` | `topo/edit.server.ts` `saveTopoLinesRow` | upserts and erases `topo_routes` | `known` = drawn route ids, captured at the first edit |

Every handler records the change through `createUpdateEvent`, which diffs and writes nothing when nothing changed,
and folds into an open event of the same object within 15 minutes. None can move or reparent (that is `*.move`).
`blocks.estimateLocation` runs only as a side effect of a topo photo upload, which needs a connection, and stays out.

Why this conflict rule: sync engines leave stale-edit detection to the app (PowerSync's default is per-field last
write wins); collaborative editors merge per property; whole-record rejection has no advocate for offline work.

## Goals / Non-Goals

**Goals:**

- One save path for online and queued edits, with the same conflict rule.
- No server schema change; reads stay as they are (PowerSync reads the synced tables, Zero build untouched).

**Non-Goals:**

- Changing any other form's save shape (follow-up issue), or the Zero build's behaviour beyond the shared handlers.

## Decisions

### D1. An edit sends its changes with the values they replace

The edit forms keep showing the whole entity. On save, the form compares its values with what it was seeded with and
adds one optional arg, `was`: for each changed scalar field the seeded value, and for `tags` and
`firstAscensionists` the seeded list. The full current values travel as today. The handler then:

- writes only the fields named in `was`;
- per named field: stored equals `was` → write the new value; stored equals the new value → nothing to write
  (a resend, or someone made the same change); anything else → conflict;
- for a list: applies `added = now - was` and `removed = was - now` to the stored list; adding what is there or
  removing what is gone does nothing, so lists never conflict;
- any conflict refuses the whole edit before its first write, with a message naming the fields and the stored values
  (`routes_fieldChanged` and siblings).

`was` is client input at a trust boundary: each mutator declares it as a `z.strictObject` of exactly its editable
fields (as `merge*Schema.values` do), never `id`, `parentFk`, `areaId` or `blockId`, so a forged `was` cannot reparent
around `*.move`'s gates. The compare runs after the `requireRow` gate. Tags pass through `allowedTags` before the
diff. Mention notifications and the history event are computed from the fields actually written, so a stale
description carried along by a grade-only edit notifies nobody.

An edit with no `was` (a tab from before the release) keeps today's behaviour, `known` check included: args only
widen (AGENTS.md). Field values are compared with `changed()` (`event/event.server.ts`: ends trimmed, null equals
`''`), moved to a module the client also imports, so the form's diff and the handler agree; else an untouched
description the editor gave a trailing newline lands in `was` and a grade-only edit is refused over it.

**An online conflict has a way out.** A refused form keeps the typed values and shows which field changed and to
what. Once the entity's server copy is on the device, the form rebases `was` for those fields onto it, so saving
again replaces the other member's value knowingly. Today name, description and grade never refuse; after this they
refuse once, visibly.

Alternatives: a whole-record `version` column (PowerSync strategy 2) refuses an offline grade fix because someone
fixed a typo, and needs a migration; per-field timestamps (strategy 3) depend on device clocks and add a column per
field; a conflicts table (strategy 5) adds a synced table and a review screen for a rare case. Comparing values needs
no schema change and no clock, and the `stored equals new` case answers a resend after the write id expired as
applied with no key in the args (spec: "An edit applies once however late it is sent").

This dedupes on stored state, not on a key in the args, so the rule in AGENTS.md and the comment in `queueable.ts`
("must deduplicate on a key in its args") gain the second form: an edit entry dedupes on its `was` and new values.

### D2. Pin and topo lines stay whole values

A pin is one value: `was` carries the seeded pin (lat, long, estimated, or none), compared with the stored pin by
`blockPinFingerprint`'s quantisation. `blocks.update` with `was` checks that instead of `known`; `blocks.setLocation`
gains the same optional `was`, compared on lat and long only, since its args carry no `estimated` and the handler keeps
the stored flag.

Topo lines gain an optional `was`: a fingerprint (`$lib/forms/fingerprint.ts`) of the drawn lines' route ids, stored
`path` text and top types, captured at the first edit like `known`. Both sides hash the stored text as synced, never
the editor's parsed and re-serialised points (`serializePoints(dropAdjacentRepeats(...))` is not byte-identical for
every stored path), so client and server agree on any stored topo. Today `TopoLine` (`topo/dto.ts`) carries only
parsed points, so the topo mapper (both engines' resources) gains the stored `path`, and the editor keeps it in its
basis; both sides hash the set the handler's `visible()` filter keeps, as `known` does. After a save, the editor
rebases `was` on the path text it sent, which the handler stores as sent.

Topo saves also gain an optional `touched`: the route ids whose line the save upserted or erased against the
first-edit capture. The payload stays the whole set (the handler erases what it leaves out); `touched` only tells a
restore which lines are the save's own (D3). A line another member redrew meanwhile then
refuses the save, which the route-id `known` alone misses; one's own nudges come after the capture. `known` stays for
tabs without `was`. The handler stores the payload's path text as sent, so "stored lines equal the payload" compares
that text and answers a resend as applied. Merging geometry is not attempted. AGENTS.md's "topo omits paths" and the
comment in `topo/fingerprint.ts` gain this second fingerprint.

### D3. Five queue entries, one per mutator

`area/queue.ts`, `block/queue.ts` (update and setLocation), `route/queue.ts`, `topo/queue.ts`, listed in
`queueable.ts`, each beside its entity's `mutators.ts` like `ascent/queue.ts`. Each `apply` writes the new values to
the synced tables on the device and sets the local `pending` column:

- routes: `routes` columns, `routes_to_tags` and `routes_to_first_ascensionists` rows by the same diff as D1. A first
  ascensionist named by text with no row yet gets a device row with a negative id (the ascent queue's `nid` idiom),
  which the server's copy replaces.
- blocks: `blocks` columns and its `geolocations` row; setLocation the `geolocations` row and the block's `pending`.
- topos: `topo_routes` rows of the payload, the erased ones deleted, and the topo's `pending` (read by the D4 gate;
  no badge, the lines show on the topo).

The community grade and rating (`user_grade_fk`, `user_rating`) are recomputed by the server only, as for an ascent
logged offline: an offline grade edit shows in the edit form and with the "Not uploaded yet" mark at once, and the
grade lists and the route page show updates once it uploads.

Every device-made row in a synced table (a block's first `geolocations` row, new `routes_to_first_ascensionists`,
`first_ascensionists` and `topo_routes` rows) takes an id that cannot collide with a server id, by the same idiom.

`reopen` returns the entity's edit form (`/areas/<id>/edit`, `/blocks/<id>/edit`, `/routes/<id>/edit`, the topo
editor `/blocks/<id>/topos/edit`, the move step for setLocation) while the entity is on the device, else nothing;
`WriteOutcomes.svelte` appends `restore=<write id>`, as for ascents, joined with `&` when the link already has a
query (the topo editor's `?topo=<id>`). A refused setLocation restores into the move step's pin picker, not a form
store. A restored form starts from the device's current row and lays on it only what the refused group changed:
the fields named by the union of its `was` keys, its list adds and removes replayed against the device's lists, its
pin, and for topos the lines of the routes in its saves' `touched` (from the refused payload, or erased when absent
from it). Every other field keeps the device's value,
so a restore never writes back a field the offline edit did not touch. Its `was` is the device row, never the refused
args' `was`, which the refusal proved stale. It dismisses the refusal on save, as `routes/[id]/ascents/add` does.

### D4. Edits of one entity chain through a subject key

`QueueEntry` gains `subject(args)`: `areas:<id>`, `blocks:<id>`, `routes:<id>`, `topos:<id>`. The uploader checks
it first, before the early send of an intent that names no device row (`upload` in `queue.ts`): a subject marked
refused in `queued_rows` refuses the intent unsent with `cause` = that root (the existing cascade, so the notice
groups them); when the server refuses an intent that has a subject, the uploader marks the subject refused under that
intent. A route edit's subject is the route alone: the topo editor's route form (`TopoEditRouteForm`) shares it,
lines are `topos:<id>`. Ascents and comments have no subject and upload as today.

Order alone makes a second edit correct: its `was` is read from the device, which already shows the first edit, and
the server holds exactly that once the first applied (D1).

**After an upload, the entity waits for the server's copy.** PowerSync puts the server's values back only at the
checkpoint after the upload queue empties (D5), later than `uploadData` empties `queued_rows`. Until then the device
may still show refused values, so an edit opened then would take a stale `was`. The signal is the row itself: `pending`
set and no queued intent with that subject means uploaded, server copy not here yet. A form that OPENS in that state
says it is waiting for the server's copy and offers no save (`queued_waiting`); a form already open keeps its values
(D1's way out). A `pending` row with a queued intent of its subject stays editable, which is the offline chain. The
gate holds only while online: offline, no copy can arrive. The uploader has emptied `queued_rows` by then, so an edit
made offline after a refused upload is sent on its own, its `was` read from the refused values still on the device.
D1 keeps it safe: if it touches a field the refusal was about, it is refused under its own notice; otherwise it
applies. The topo editor reads the topo's `pending`.

**Open restores the newest edit.** A notice shows one root with the writes refused with it. `Refusal.id` stays the
root's id (the notice key, `?restore=` and Dismiss, which settles the group). For an entry with a subject,
`watchRefusals` sets `args` to the newest write of the group, since each edit carries the full form values including
the earlier ones; for ascents and comments it stays the root's.

### D5. The pending mark is a local column

`scripts/generate-powersync-schema.ts` adds `pending` to `areas`, `blocks`, `routes` and `topos`, as for ascents and
reactions. `apply` sets it; the server's copy arriving after the upload replaces the row and clears it. A refused
edit's optimistic values give way the same way: PowerSync replaces locally changed rows with the source database's
state once the upload queue is empty and synced (its docs: "the synced result replaces the local change").

The mark reaches the screen as for ascents (`ascent/mapper.ts` maps `pending` into the DTO): the area, block and
route detail mappers and DTOs carry `pending`, and the three detail pages pass it to `EventMeta.svelte`, which shows
the `queued_notUploaded` badge in place of the time.

### D6. A refusal names its subject

`QueueEntry` gains `describe(args, db)`: the entity kind and display name read from the device (`common_area`,
`common_block`, `common_route`, `areaTypeLabel` for a typed area; `toDisplayName`, `blockName` for blocks), or
nothing when it is gone. `watchRefusals` adds it to `Refusal`; `WriteOutcomes` shows "Route Kante: edit not saved"
and the server's message. Ascent and comment entries get it too (the route's name). Emoji and read marks are refused
only when their subject is gone, so they get none. A conflict message shows a grade in the reader's grading scale.

### D7. Topo lines offline

`Image.svelte` already sets `failure = 'offline'` when the photo cannot load offline, and `TopoEditorStage` shows
`topo_photoOffline`, and `TopoImageBox.overlayReady` already hides the drawing overlay. What is left: the HUD actions
and Save stay enabled on a missing photo; they are disabled too. The service worker's `images` cache (CacheFirst) is what makes a photo seen before available.

## Reads, writes, remotes

Reads are unchanged (PowerSync synced tables; Zero queries in the Zero build). The five writes stay Zero custom
mutators with widened args; in the PowerSync build they queue. No remote function changes.

## Schema

No server schema change and no backfill. The PowerSync client schema gains local `pending` columns on `areas`, `topos`,
`blocks`, `routes` (`npm run generate:powersync`).

## Risks / Trade-offs

- [A semantic clash passes the field check: a grade fixed online while the offline description still names the old
  grade] → accepted; the edit history shows both changes. Showing who last edited on the form is a later step.
- [Normalisation mismatch makes a resend look like a conflict] → `changed()` shared by form and handler, with a
  resend test per mutator.
- [The device-made first ascensionist row lingers if the server names it differently] → the server's copy replaces
  the link rows on sync; the orphan device row is deleted with the next checkpoint as any local write.
- [Optimistic revert after refusal relies on PowerSync replacing locally changed rows] → a queue test refuses an edit
  and asserts the device row shows the stored values after sync.
- [A resend after the write id expired (30 days) applies twice when the field went from `was` to new and back
  meanwhile] → accepted: it needs a lost answer, a resend past 30 days and a field changed back to its old value.
- [The `pending` column reaches the cross-engine parity check] → its detail cases use `toMatchObject`, which ignores the extra key; it stays green.
- [Description edited twice, online and offline, refuses the offline one] → by design; the notice offers the text
  back through the form.

## Migration Plan

Ship in one release; no data migration. Mutator names and existing args stay, so open tabs keep today's behaviour
across the deploy (`known` without `was`). Rollback is a revert. New-shape writes send `was` and no `known`, and today's
route, block and topo handlers refuse a missing `known` as stale, so a write queued before a rollback is refused
and restorable from its notice, never written unchecked. Area edits, which have no `known`, apply as today.
