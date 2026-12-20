# Tasks

Every new test counts only once seen red: make the one production edit that should break it, run, revert (AGENTS.md).

Tests go only at these seams, each the public boundary the project already tests at:

- **S1 queue entries** (`queue.creates.server.test.ts`, `queue.edits.server.test.ts`): an edit of a waiting ascent waits on its create's uuid; the ascent create keeps its group; the group's text is the create's notes, then the edit's. Misses what the form submits.
- **S2 refusal grouping** (the queue engine's refusal tests, beside the block group's): a refused ascent create holds its edit as one dependent; after `requeue` the edit goes after the create, in order; a second edit is refused under the first edit's notice. Misses the UI.
- **S3 server `ascents.update`** (`mutators.server.test.ts`): an update naming a create's uuid lands, folds into the creation (one activity entry) and sends the climber no "ascent edited" notice. Misses the device.
- **S4 edit page** (its `page.svelte.test.ts`): opens for a negative nid and a uuid; the `ascents.update` args it submits name the uuid, an uploaded ascent's its serial; media disabled with "Available once it's uploaded" and no background-upload hint. Misses the queue.
- **S5 `AscentRow`** (`AscentRow.svelte.test.ts`): a waiting row shows Edit, delete, "Waiting to upload." and no link to its own page; an uploaded row is unchanged. Misses where the link leads.
- **S6 ascent add page reopened from a refusal**: seeds the create's values under its own uuid; saving requeues the group instead of dismissing it. Misses the notice.

No unit tests of `ascentEditSeed`, the dto schema or `rowRef`: S4 and S1 cover them.

## 1. Edit an ascent that has not uploaded

- [x] 1.1 Name a waiting ascent by its device uuid in the edit form: keep `uuid` on `AscentDetail`, set `id` through `rowRef` in `ascentEditSeed`, widen `ascentActionSchema.id` to a serial or a uuid as `routeActionSchema.id` does; verify at S4 that the submitted args name the uuid, and an uploaded ascent's its serial
  - Apply note (subtract): drop the `'uuid'` from `AscentDetail`'s `Omit` and its strip in the mapper, not just the type.
  - Apply note (subtract): delete `form.fields.id.set(String(ascent.id))` from the `AscentFormFields` effect instead of converting it; it runs only in edit mode, where the seed sets `id`. If S4 shows a re-seed without it, keep it reading the same `rowRef` as the seed.
- [x] 1.2 Read the ascent on `/ascents/[id]/edit` through `rowNid('ascents', ...)`; verify at S4 that the form opens for a negative nid and a uuid, seeded with the device row's values
  - Apply note: the pre-load `routeHref` is `entityHref('ascents', Number(page.params.id))`, which is `/ascents/NaN` for a uuid param; Cancel must not lead there while the ascent loads.
- [x] 1.3 Give a waiting `AscentRow` Edit beside delete, and change `ascents_waitingToUpload` in `messages/en.json` and `messages/de.json` to drop "you can change it once it's uploaded" ("Waiting to upload." / "Wartet aufs Hochladen."); verify at S5, and that the "Not uploaded yet" story still renders
  - Apply note (subtract): fold the `id < 0` branch into the uploaded one instead of adding Edit a second time: the waiting line takes the spacer's place and Report stays off for a waiting row. Its comment ("nothing can address it") goes with it.
- [x] 1.4 Pass `waiting` to `MediaGrid` in `AscentFormFields` for a device row, online too; verify at S4 that a waiting ascent's drop zone is disabled with "Available once it's uploaded" while online, and an uploaded one's enabled
  - Apply note: online, `AscentFormFields` also shows `ascents_form_mediaHint` ("Uploads run in the background...") under the grid; hide it for a waiting ascent, and assert it absent at S4.
- [x] 1.5 Verify at S3 that an `ascents.update` naming a create's uuid, sent after it, folds into the creation and sends the climber no "ascent edited" notice; seen red by breaking the fold

## 2. A refused ascent create keeps its group

- [x] 2.1 Give `ascentQueue` `keepsGroup` and a `text` of its notes; verify at S1 (dependent counted, text in order) and S2 (held as one dependent, a second edit refused under the first)
  - Apply note: `CONTEXT.md` says only an area, block or route keeps a refused create's group; extend it to ascents (`CONTEXT.md` is in `x-paths`).
- [x] 2.2 Switch the ascent add form to `refusalsWait` + `reopenCreate` and `requeue` after the save; verify at S6, and at S2 that the edit is sent after the create
  - Apply note (subtract): delete the hand-rolled refusal seed outright (`restored()`, `JSON.parse(refused.args)`, the fresh uuid per seed, `dismissRefusal` after save), as the block and route add pages hold none; dismissing a kept group would drop its dependents.

## 3. Verification

- [x] 3.1 Run prettier, eslint, `vitest --project server` and `--project browser` over the touched paths, svelte-check, `lint:unused`, `lint:duplication` and `lint:health`; all clean
- [x] 3.2 Drive the app at 375x667 and 1280x800 in airplane mode: log an ascent, edit its notes, see the row update; come online and see one ascent with the new notes and one feed entry
- [x] 3.3 Drive a refused ascent create with an edit behind it: the notice counts 1 more change, Open seeds the logged values, Copy offers both notes, saving lands the edited notes on the server
- [x] 3.4 Run `/review-loop +thermo` on the implementation once 3.1 to 3.3 pass; done when a round is clean and every `decision` item is answered

## Discovered

- [x] [blocks-PR] Same-day ascents sort waiting first, then by higher id, in `splitAscents`: a date has no time, so a waiting ascent could sort below an uploaded one from that day

## Workflow follow-up

- Run `npm run issues:gate -- edit-queued-ascents` before opening the pull request.
- Archive the change after review.
