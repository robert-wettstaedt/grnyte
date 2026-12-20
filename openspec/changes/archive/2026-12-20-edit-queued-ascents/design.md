# Design

## Context

See proposal.md for why. What exists today:

- `ascents.update` is queueable (`ascentEditQueue` in `entities/ascent/queue.ts`). Through `editEntry` it already chains on its subject, waits on a create made on the device when its `id` is that create's uuid (`refersTo: deviceRefs`, which ignores a number), and its device apply writes by uuid or nid. The server def resolves a uuid through `byIdOrUuid` in `updateAscentRow`.
- The gap is in the UI, the edit form's id, and `ascentQueue`. `AscentRow` shows only delete for `id < 0`. The edit page reads `Number(page.params.id)`. The edit form names the ascent by `String(ascent.id)`, the negative nid for a waiting row, and `AscentDetail` drops `uuid`. `ascentQueue` has no `keepsGroup`. The add form seeds from the refusal's args with a fresh uuid instead of `reopenCreate`.
- Reads: the ascent comes from the device's synced `ascents` stream (`ascentDetail`), the route and block too. Writes stay the `ascents.create`, `.update` and `.delete` mutators, all queueable. No remote function is involved.

## Goals / Non-Goals

**Goals:** reuse the area, block and route machinery for device ids, chaining and kept groups. Ascents should differ from those entities only where their data differs.

**Non-Goals:** no change to the queue engine, `uploadData`, the server mutators or the schema.

## Decisions

### Edit page resolves a device id through `rowNid`

`/ascents/[id]/edit` reads the ascent through `rowNid('ascents', () => page.params.id)`, as `routes/[id]/edit` does. A negative nid or a uuid finds the device row, and the page forwards to the serial once the server's copy arrives. `AscentRow`'s `editHref` already passes `ascent.id`, the negative nid for a waiting row; that only finds the page.

The form must name the row by its device uuid while it is on the device, as the route form does (`id: rowRef(route)`, `route/editSeed.ts`). Today `ascentEditSeed` and the `AscentFormFields` effect set `id: String(ascent.id)`. For a waiting row that is the negative nid, so:

- `deviceRefs` ignores it, and the edit neither waits on nor is kept with its create;
- the server's `byIdOrUuid` finds no row and refuses it.

So:

- `AscentDetail` keeps `uuid` (today it omits it);
- the seed sets `id` through `rowRef`, and the effect's own `id` line goes (it runs only in edit mode, where the seed already sets it);
- `ascentActionSchema.id` widens to a serial or a uuid, as `routeActionSchema.id` does;
- `serverWait`, which matches a queued create by `row().uuid`, then sees the ascent's create too.

`was` capture is unchanged.
Alternative: a second edit route for waiting ascents. Rejected because it duplicates the form and its gate.

### `AscentRow` adds Edit to the waiting branch

The separate `id < 0` branch goes: with Edit it would repeat the uploaded branch. One branch serves both, the waiting line in the spacer's place for a device row, Edit and delete gated by `canEditAscent` as now. Report stays off for a waiting row, since nobody else sees it. The line's copy, `ascents_waitingToUpload`, today says the ascent can be changed once uploaded; both locales drop that clause ("Waiting to upload." / "Wartet aufs Hochladen.").

### No media for a waiting ascent

In edit mode `AscentFormFields` renders `MediaGrid` (the add form's `MediaDropZone` is not involved). `MediaGrid` already has a `waiting` prop for an entity that has not uploaded: it disables its drop zone and shows `queued_afterUpload` ("Available once it's uploaded"), as the route page uses it. `AscentFormFields` passes `waiting` for a device row (`ascent.id < 0`), online or offline. No new prop on the page, no new copy.

### The ascent create keeps its group

`ascentQueue` gains `keepsGroup: true` and a `text` of its notes. It keeps its own `describe` (route name, `what: 'ascent'`), `refersTo` and `reopen`. `createEntry`'s name-based `describe` does not fit an ascent, so the create takes only the two fields and not the whole helper; `fallow` will judge whether a shared helper earns its place. The ascent add form switches to `refusalsWait` + `reopenCreate`, as `blocks/[id]/routes/add` does: it seeds the create's args under its own uuid and calls `requeue` after the save, so the queued edits follow. Its hand-rolled refusal seed (parsing the refusal's args, a fresh uuid per seed, `dismissRefusal` after save) is deleted, not kept beside it.
Alternative: reopen with the device row's latest values. Rejected so a refused ascent behaves like a refused area, block or route.

### Activity and notifications need no code

`updateAscentRow` records an `update` event that folds into an earlier verb (`createUpdateEvent`), and `notify` drops the actor, so the climber's own edit should need no code. Task 1.4 proves the fold into the creation; if it does not fold, that task grows into the fix.

## Risks / Trade-offs

- [A reopened add form now keeps the refused create's uuid where it minted a new one] → a re-save after a lost answer still makes one ascent, the same guarantee the guidebook forms rely on.
- [An edit's `was` reflects the create's values; if the reopened form changes the same field, the requeued edit is refused as changed first] → the same behaviour as a block, and stated by the spec's kept-group rule.

## Migration Plan

Client-only, no migration. Tabs loaded before the deploy never show Edit on a waiting row. Rollback is a plain revert: intents already queued are ordinary `ascents.update` calls that the server accepts either way.
