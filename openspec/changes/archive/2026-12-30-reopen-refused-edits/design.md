# Design

Native paths are under `apps/native/src/`.

## Context

A refusal lives in `write_outcomes`, a table of the device only. `readRefusals` answers each with its `id`, the mutator's
`name`, all `writes` of a group of refused edits (oldest first, the args as JSON), its `conflicts` and `href`, the address of its
form while its subject is on the device. In a write, `was` names the fields it changed, with the values they replaced.

For ascents everything exists (#1802, #1803):

- `ui/refusals/openHref.ts` names the writes that Open knows and adds `?restore=<id>`. `RefusalCard` hides Copy on an edit with Open.
- `readAscentEdit` (`ascents/form/device/opened.ts`) reads the ascent and its refused edit at once: `keptEdit` finds it, `refusedEdit`
  turns its args into the form's values, `restored` answers what the form starts with, `reasonOf` says why.
- `AscentEditSteps` hands that to `useEditForm`, saves through `saveAgain`, which clears the notice, and shows the reason with `useReopened`.

`restored` answers `values` (the refused values on the row), `seed` (what the save replaces) and `choices` (the conflicts). A
row whose `pending` is 1 can still show the refused value. `beforeWrites` then takes it back for the `seed`, or the save would find
nothing to send and the edit would be lost.

The forms of areas and blocks go through `forms/edit/EditSteps.tsx`, the route's through `route/form/RouteSteps.tsx`. Both use
`useEditForm` and read their row with `useEditable`. All reads are of the device; nothing is read from the server.

## Guidelines

No new control, page or text. Effort small, deviation none. The motion is what exists: the notice slides out when a form opens and
back when it is left without saving, a choice fades its field over, and the form is the modal that is there. Values do not animate in, because the form
shows its fields only once the row and the refusal are both read.

## Decisions

### 1. One read and one hook for every edit form

The three steps that the ascent form does by hand move to where all edit forms share them, instead of being written three more times:

- `forms/refused/withRefused.ts` (new) wraps a form's read. It answers the row with `refused`, which holds `form` (`Restored`), `reason` and `refusal`, or
  `undefined` where none is kept. It takes the mutator's `name`, `restore`, how a row and a write's args become the form's values, and the
  lists of the form (decision 2). `readAscentEdit` becomes a call of it, and `refusedEdit` goes.
- `useEditForm` takes that `refused` whole. It saves through `saveAgain` and shows the reason through `useReopened` itself, so
  `AscentEditSteps` loses both and the other forms pass one property. `AscentSteps`, which logs a new ascent, keeps using them directly.

The read is made once, in state, with the `restore` that the page opened with: `useFormRow` needs the same function on each render, and
a later page of the form has no `restore`.

`keptEdit` compares the ids in the args with the row's `id` and `nid`. `readEditedArea` leaves those and `pending` out today, so it answers its row whole.

### 2. Lists come back as the person's own changes

`restoreFields` puts a field back whole. For tags and first ascensionists that would put the old list over the newer one, and the
save, which compares with the newer list, would remove what somebody else added. `restoreList` in the web app applies each write's own
additions and removals. It moves to `packages/shared/src/forms/was.ts`, and the web imports it from there.

`restored` gets an optional last argument `lists`: the fields that are lists, each with the function that names an entry: the tag itself, and `climberKey` for a
first ascensionist, as the server and `applyClimbers` compare them. Those fields go through `restoreList`, all others through `restoreFields`.

On a `pending` row the lists of the `seed` are taken back with `restoreList` too, over the group turned around (`undone`: newest first, each
write's `was` and new value swapped). `beforeWrites` builds on the same `undone`. Taking back is not all or nothing as for a field: it removes the
person's additions and puts their removals back, whatever else the list holds. Where that names an entry the server already has or no longer has, its own
merge makes the save a repeat without effect.

The server never reports a conflict for a list, so a list never has a choice.

### 2b. A field that changed since has its choice too

Added in the code review. The refusal names only the fields that the server compared. Another member can change a further field of the same edit
afterwards, and a second edit that was refused with the first was never compared at all. The `seed` holds the present value, so the save would replace it
without a word. `restored` therefore also makes a choice for each field, lists aside, whose value on the device is neither the one the edit replaced nor
the refused one. Who changed it is not known on the device, so the choice says "Someone else". The web's `routeRestore` still lacks the rule.

### 3. A location that is not on the device

A block can name a location that has not arrived yet, which the form's values hold as `undefined`, "not known". `replaced` never
sends such a location, so a refused one would be dropped without a word, and the notice with it.

`restored` therefore takes a field that is `undefined` on the row from the oldest write that names it: that is the `seed`, and a choice for it has no
`theirs` until the location arrives (`arrived` does that already). The server then compares with the location that the person had replaced, and refuses once more
if somebody else moved it. Waiting for the location instead would keep the whole form closed offline.

`beforeWrites` gets that rule: it also takes back a field whose value on the device is `undefined`. `restored` calls it for all fields on a `pending` row,
and otherwise for the unknown ones only.

### 4. The queued args as form values

Each form turns the args back, for the new values and for `was`:

- Areas and blocks (`forms/edit/edited.ts`): name and description, and `pin` from `lat`, `long` and `estimated` ("true" or missing), with
  `spotAt`, which gives every location the same order of keys. Without coordinates it is `null`, a removed location; `restoreFields`
  reads that only where `was` names `pin`. `was.pin` is a location already.
- Routes (`route/form/device/values.ts`): the reverse of `texts`. Grade, rating, year and `userFk` are texts in the queue, and an empty one is `null`. A write
  holds only the fields that `was` names, so it takes missing ones.

`beforeWrites` and `restored` compare with `changed`, which turns both sides into text: any two locations then read as the same. Both
compare with the new `differs` in `packages/shared/src/forms/was.ts` instead: `changed`, with an object compared by its JSON. Without it, a
location that somebody else set, or that the person set later with "Move on the map", would be taken for the refused one. `changed` itself stays:
the server's compare and the change log of the feed share it, and need no change.

### 5. When there is no Open

`openHref` learns the three names. For an edit it answers nothing when the server's message is `form_noPermission`: the form would only say that the row
may not be edited, and Copy, the last way to the words, would be hidden by Open. A refused new ascent keeps Open, because its form has no such check. The
message comes bare or wrapped by `formError`; `sync/refusal.ts` has the parser, and exports the code from it.

### 6. A tag that the region has removed

The server drops a tag that neither the region nor the route has, and still answers "saved". A form that shows such a tag would promise what the save
does not keep. So a restored tag that the region no longer offers is taken out of `values`, unless the `seed` has it. The `seed` decides and not the row,
because a `pending` row still holds the refused tag. The route's read answers the region's tags together with the row.

## Risks

- `useEditForm` serves all four edit forms and has no test runner. What it takes over is moved, not new, and is driven in the app for each form.
- `restored` gets one more argument and one more rule. An ascent's values are never `undefined`, and it has no lists, so nothing changes for it. Its tests stay.
