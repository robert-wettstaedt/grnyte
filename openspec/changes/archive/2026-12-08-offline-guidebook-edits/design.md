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

**An online conflict has a way out.** A refused form keeps the typed values and shows the D8 note and switch on each
field that changed (no value in text: a description does not fit). Once the entity's server copy is on the device, the form rebases `was` for those fields onto it, so saving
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
editor `/blocks/<id>/topos/edit`; setLocation also `/blocks/<id>/edit`) while the entity is on the device, else nothing;
`WriteOutcomes.svelte` appends `restore=<write id>`, as for ascents, joined with `&` when the link already has a
query (the topo editor's `?topo=<id>`). A refused setLocation restores into the block form's location field
(`restoredPin`). A restored form starts from the device's current row and lays on it only what the refused group changed:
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
lines are `topos:<id>`. Ascent creates and comments have no subject and upload as today; ascent edits have one (D10).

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
only when their subject is gone, so they get none. The notice stays generic ("Someone else changed it before you");
the conflict itself is shown in the form (D8).

### D7. Topo lines offline

`Image.svelte` already sets `failure = 'offline'` when the photo cannot load offline, and `TopoEditorStage` shows
`topo_photoOffline`, and `TopoImageBox.overlayReady` already hides the drawing overlay. What is left: the HUD actions
and Save stay enabled on a missing photo; they are disabled too. The service worker's `images` cache (CacheFirst) is what makes a photo seen before available.

### D8. The edit form is the conflict viewer

> Superseded after archiving: the note now shows the avatar and time beside the label, names the author on the Theirs
> side and keeps the sentence for screen readers (`ConflictNote.svelte`, main spec `sync/offline-edits`).

Designs: the canvas "Offline edit conflicts: designs" (phone and desktop form, pin, topo, entity page). This section
is the spec of record; the canvas only illustrates it.

**What a refusal carries.** `fieldEdit` (`forms/was.ts`) collects every clashing field, not only the first, and a
conflict refusal's `details` gain `conflicts: [{ field, by, at }]` beside `field`. Every conflict refusal on the
`was` path answers `queued_fieldChanged`, pin and lines included; the per-entity `*_fieldChanged` keys with a stored
value never shipped and go. The server
reads them in the handler's transaction right after the compare: for each clashing column, the newest `changes` row
joined to its `events` row, matched on the event's object (a change row's own object columns are null for the
event's object) and the column. `by` is `events.actor_fk` (null once the account is deleted), `at` is
`events.created_at`, which the 15-minute fold moves to the last save. A field with no logged change (import, seed)
gets `by: null, at: null`, and the note omits the time. The caller already passed the edit gate, and `changes` is
readable at region read, so the read exposes nothing the activity feed does not.

**Topo lines.** The topo `was` hashes the whole visible set, so it cannot say which line clashed. Topo saves widen
again with an optional `wasLines`: for each route in `touched`, the stored path text the editor captured at the first
edit (null when it had no line). The refusal rule is unchanged (the whole-set hash); on a refusal the handler lists as
`{ line: routeId, by, at }` each touched route whose stored path differs from both `wasLines` and the payload, and
reads `by` and `at` from the newest `topo` change of that block whose event metadata names this topo and whose old and
new values differ on that route. A topo refused only because someone redrew an untouched line has no clashing line:
it restores with no panel, and saving replaces nothing of theirs (D3 keeps untouched lines from the device).

**How it reaches the form.** Every hop carries `conflicts`: `refuseWithField` and `RefusalDetails`
(`zero/server/serverMutator.server.ts`); the topo handler, which today throws a Kit `error(409)` that `kitRefusal`
reduces to `{ status }`, refuses through the same callback as the other handlers (`topo/mutators.server.ts` passes
it); the `/api/sync/mutate` answer (`syncMutate.server.ts`, widen only; the native
contract has no mutate entry), the uploader's `Sender` and `outcomeOf` (`powersync/queue.ts`), a new local
`write_outcomes.conflicts` text column (`powersync/localTables.ts`, client schema), `watchRefusals` into `Refusal`; an
online save in the PowerSync build waits in `write.powersync.ts` `queue()` on `answerOf`, which reads the outcome
before `settle()` deletes it, so `Outcome`, the `Answer` type and `writeResult.ts` `refusal`/`WriteRejection` carry it
too; in the Zero build `write()` (`zero/write.ts`); and in both builds `conflictBasis` (`forms/was.ts`) and the form
store's `submit`, which read only `field` and `message` today. The device stores `by` as the user
id only: the name is resolved at render from the engine's user rows (PowerSync syncs the members of the caller's read
regions), so an account deleted later loses its row and reads "Someone else", as the privacy page promises. The
caller's own id reads "You".

**The view.** `FieldWrapper` takes an optional `conflict` (`by`, `at`, the picked side, a setter) and renders, above
the field, one note row: `Avatar` at 20px, the sentence ("{name} changed this while you were offline", "while you
were editing" online, "Someone else" with the neutral avatar when `by` is null or has no row) flexing and wrapping,
the relative time right-aligned with `nowrap`. Under it Skeleton's `SegmentedControl` with Mine | Theirs, no values
in the labels, Mine preselected. The form state, not `FieldWrapper`, swaps the field's value: it keeps Mine and
Theirs per field, and typing after picking Theirs makes the typed text Mine's value. Theirs is the device's current
value, so while the row is still `pending` (the server's copy not here yet) Theirs is disabled. A strip at the
form's top counts the conflicted fields. Area, block and route forms render every field through `FieldWrapper`.

The switch maps onto D1 without a new arg: Mine sends the field with `was` = the device's value; Theirs drops the
field from `was`, so nothing is written for it. A pin or topo line uses one floating panel component with the same
note row and switch, in BlockForm's location field (where both `blocks.update` and setLocation restore); the map or photo draws both versions,
the chosen one solid and the other as a dashed ghost, each tagged Mine or Theirs. On a topo, Theirs takes the route
out of `touched` and keeps the stored line in the payload.

Motion: the thumb slides at `motion(150)`, the field's value cross-fades (`fade`), the note row, the strip and the
review line enter and leave with `slide`; `prefersStill()` skips all of them.

### D9. A refused edit is kept until resolved

`write_outcomes` rows of edits never expire (`keep()` drops only applied rows). A refusal is matched to its entity by
its entry's `subject(args)` key (`Refusal.subject` carries no id). The review line is one component (avatar stack of
the editors, then "Your offline edit was not saved: Anna and 1 other changed this route while you were offline", and
Review below), shown under the title of the area, block and route pages; a refused topo save or setLocation shows on
its block's page. The refusal list gains an answered phase, and a detail page renders its body only once both its
row and the refusals have answered (both are local reads), so the line never lands above content already shown.
Review and the page's Edit open the refusal's `reopen` link with `restore=` (the block form for setLocation, the topo
editor for lines), and the edit routes and the topo editor seed as a restore whenever their subject has a refusal,
so leaving the form loses nothing.

The notice's "Discard my edit" adds the refusal to a shared hidden set read by the notice, the review line and the
restore seeding, and shows `notifyUndo` with a finite duration and an on-close callback that tells Undo from any other
close: on a timeout or the toast's close button `settle()` runs, on Undo the refusal leaves the hidden set. If the app closes first, nothing was
deleted and the notice returns. An edit whose subject is gone has no form: the notice says so and offers
`queued_copy` when the edit changed a name or description.

### D10. Ascent edits

An ascent edit follows D1 to D9 as a route edit does, scalars only: the route form is the model, since its inputs
(grade, rating) also hold their value in component state.

- **Server.** `ascents.update` takes its own `updateAscentSchema` (the shared `ascentActionSchema` plus `was`, a
  `z.strictObject` of `dateTime`, `gradeFk`, `humidity`, `notes`, `rating`, `temperature`, `type`), so the create's
  args do not widen. `updateAscentRow` gates first (`requireRowForm`, unchanged), then `fieldEdit` checks `was`
  against the row; a clash refuses through the `refuse` callback (`refuseWithField`) the server mutator passes, as
  `updateAreaRow`'s does, so `conflicts` (who and when, from `lastChanges` on the ascent's update events) reach the
  device. The update writes only the changed fields. The grade and rating recompute and the accolades run after the
  write as today; the climber's notification stays gated on a changed field, and mentions are notified only when
  `notes` was written (D1).
- **Queue.** `ascent/queue.ts` gains an `ascents.update` entry built like `editEntry`: `subject` is `ascents:<id>`
  (`SubjectTable` gains `ascents`; the create keeps none), `apply` goes through `writeEdit` with `was` (only the named
  fields) and sets `pending`, and `text` carries the notes, as the area entry's does. `describe` reads the ascent's
  route from the device and returns `{ kind: 'ascent', name: <route name>, page: 'ascents:<id>', what: 'edit' }`;
  the notice reads "Ascent on Kante: edit not saved". `reopen` is `/ascents/<id>/edit` while the ascent is on the
  device (`onDevice` and `describeRow` gain the `ascents` table).
- **Created vs edited.** `pending` marks both a row logged offline and an uploaded row with a queued edit. Only the
  first has the device's id (a negative `nid`), so `AscentRow` gates Edit and Delete on that, not on `pending`; the
  "Not uploaded yet" badge still follows `pending`. `AscentDetail` gains `pending` (the edit gate of D4 and
  `editSession` read it). Editing a row before it uploads stays with #1242.
- **Conflict form.** `ascent/editSeed.ts` gives `ascentEditSeed` (all seven fields, in the shape the inputs hold),
  `ascentEditWas` and `ascentRestore`, as `route/editSeed.ts` does. The edit page seeds the store with all seven and
  passes `editSession`'s conflicts and the restored ascent to `AscentFormFields`; in edit mode its inputs seed from
  the store, not the `ascent` prop, so a restore shows the refused values. Each component-state input (type, grade,
  rating, date, temperature, humidity) gets a `FieldAccess` and an effect calling `typed`, as `RouteFormFields`
  does for grade and rating. Notes and type, grade, rating and date take the note and switch through their
  `FieldWrapper`; temperature and humidity, which have none, get one `FieldConflict` each inside the conditions
  disclosure, which opens when either clashes.
- **Review line.** On `AscentRow` (`keptEdit('ascents:<id>')`), wherever the row is drawn: the route page's preview,
  `/routes/<id>/ascents` and the profile logbook (`ProfileView`). Each of these holds its rows until
  `refusalsAnswered()`, as the route page does (D9), so a line never pushes drawn rows down. The ascent has no page of its own (`/ascents/<id>` forwards to the route), so the top
  notice keeps showing on the route page and steps back only on the restore form, which `shownOnPage` already
  covers through the refusal's `href`.
- **Media.** `MediaGrid` disables adding while `!isOnline()` and shows `ascents_form_mediaOffline` ("Photos and
  videos need a connection."), as the log form's drop zone does. This covers the route page's grid too.

## Reads, writes, remotes

Reads are unchanged (PowerSync synced tables; Zero queries in the Zero build). The five writes stay Zero custom
mutators with widened args; in the PowerSync build they queue. No remote function changes.

## Schema

No server schema change and no backfill. The PowerSync client schema gains local `pending` columns on `areas`, `topos`,
`blocks`, `routes` (`npm run generate:powersync`).

## Risks / Trade-offs

- [A semantic clash passes the field check: a grade fixed online while the offline description still names the old
  grade] → accepted; the edit history shows both changes, and D8 names who changed a clashing field.
- [The conflict note shows another member's name] → it is the name the edit history already shows to region members.
- [Normalisation mismatch makes a resend look like a conflict] → `changed()` shared by form and handler, with a
  resend test per mutator.
- [The device-made first ascensionist row lingers if the server names it differently] → the server's copy replaces
  the link rows on sync; the orphan device row is deleted with the next checkpoint as any local write.
- [Optimistic revert after refusal relies on PowerSync replacing locally changed rows] → a queue test refuses an edit
  and asserts the device row shows the stored values after sync.
- [A resend after the write id expired (30 days) applies twice when the field went from `was` to new and back
  meanwhile] → accepted: it needs a lost answer, a resend past 30 days and a field changed back to its old value.
- [The `pending` column reaches the cross-engine parity check] → its detail cases use `toMatchObject`, which ignores the extra key; it stays green.
- [Description edited twice, online and offline, refuses the offline one] → by design; the conflict form offers Mine
  or Theirs for it.

## Migration Plan

Ship in one release; no data migration. Mutator names and existing args stay, so open tabs keep today's behaviour
across the deploy (`known` without `was`). Rollback is a revert. New-shape writes send `was` and no `known`, and today's
route, block and topo handlers refuse a missing `known` as stale, so a write queued before a rollback is refused
and restorable from its notice, never written unchecked. Area edits, which have no `known`, apply as today.
