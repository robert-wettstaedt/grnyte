# Tasks

## 1. Fix: an edit of a refused or dropped device row (commit 1)

- [x] 1.1 Write a failing browser test in `src/lib/powersync/queue*.test.ts`: a queued create refused, then an edit naming its row; and a create dropped, then an edit naming it. Verify both fail on today's `queue.ts:224`.
  - Apply note (P34): no existing entry edits a device row; build the case from a synthetic test entry.
- [x] 1.2 Make `refersTo` return a list and check it in `upload()` before the `subject` branch (`queue.ts:223-224`); verify 1.1 passes and the existing queue tests stay green.

## 2. Per-account budget on the write route (commit 2)

- [x] 2.1 Skip `/api/sync/mutate` in `lib/hooks/rate-limit.server.ts`, matched on `request.url` through `requestPath`; verify with a unit test that a 501st request from one IP to the route is not refused by the hook.
  - Apply note (P59): `requestPath` is not exported (`hooks/auth.server.ts:354`); export an `isSyncMutate` beside `isAppApi` and match the exact path, not `SYNC_API_PREFIX`, so other `/api/sync/*` paths keep the IP budget. The no-database-query test accounts for `outdatedRefusal`'s cached `app_versions` read.
  - Apply note (P20): update the "Rate-limited: its callers are browsers" comment on `SYNC_API_PREFIX` (`hooks/auth.server.ts:347`).
- [x] 2.2 In the sync handler, split token verification from the session load, count per account between them (1000 per 15 min, 429 over), and count a failed verification or an ended session against the client address; verify with `*.server.test.ts` cases for the four `sync/write-path` scenarios and that an over-limit request makes no database query.
  - Apply note (P25): the route passes `getClientAddress()` into `handleSyncMutate`.
  - Apply note (P60): `syncMutateAuth.server.test.ts:6-7` mocks `zeroCaller`'s joined `{ ok: false }` shape and is rewritten with the split; the `userRegions == null` 500 guard (`caller.server.ts:27-29`) moves with the permissions load after the count.
  - Apply note (P77): `mutationCaller` is `zeroCaller`'s only caller; write verify, count and load straight into it and delete `sync/server/caller.server.ts` with its `alongside` callback, rather than keeping a split helper.

## 3. Shared not-uploaded badge (commit 3)

- [x] 3.1 Extract the inline "Not uploaded yet" badge from `Comments.svelte:212-217` and `AscentRow.svelte:147-152` into one component; verify by Storybook fingerprint equivalence for `AscentRow.stories.svelte` and a component test for Comments.

## 4. Device uuid on areas, blocks and routes (commit 4)

- [x] 4.1 Add `uuid` (default `gen_random_uuid()`, not null, unique) to `areas`, `blocks`, `routes` in `schema.ts` with a column comment naming the first build that reads it; run `generate:drizzle`, `generate:zql`, `generate:powersync`; verify on the throwaway stack (`ci/local.sh`) that every existing row has a uuid.
- [x] 4.2 Add the `retired_uuids` table (`uuid`, `kind`, `row_id`, `region_fk` without a foreign key, `created_by`, `retired_at`) to `schema.ts`, with RLS enabled, no policies and table grants revoked; verify on the throwaway stack that an `authenticated` session can neither select, insert nor delete on it.
  - Apply note (P49): `region_fk` is not a foreign key to `regions`: the region delete removes the region in the same transaction (`region/delete.server.ts:99`).
- [x] 4.3 Add the AFTER DELETE, BEFORE INSERT and AFTER INSERT row triggers on `areas`, `blocks`, `routes`, `ascents` (SECURITY DEFINER, `search_path = ''`, EXECUTE revoked from `PUBLIC, anon, authenticated`) in an appended migration; verify on the throwaway stack that a hard delete retires the uuid, a region delete retires every uuid in it (ascents included), an insert with a retired uuid and a different serial or region is refused with the custom SQLSTATE, a matching insert succeeds and clears the row, and `has_function_privilege('authenticated', ...)` is false for each trigger function.
  - Apply note (P53): make `uuid` immutable (a BEFORE UPDATE trigger raising on `NEW.uuid <> OLD.uuid`), with a test, so an UPDATE cannot set a retired uuid.
  - Apply note (P54): take `pg_advisory_xact_lock(hashtextextended(uuid::text, 0))` in both the AFTER DELETE and BEFORE INSERT triggers and look up `retired_uuids` after it, so a create racing an uncommitted hard delete cannot squat; test with two sessions.
  - Apply note (P55): the trigger functions are owned by the table owner (or a BYPASSRLS role), or their own writes to `retired_uuids` fail under RLS; `retired_uuid_owner` checks an active membership with a read role, as `my_read_regions` does.
- [x] 4.4 Add `retired_uuid_owner(kind, uuid)` (fixed kind list, member check on `auth.uid()`, EXECUTE only for `authenticated`); verify on the throwaway stack that a member of the region gets its region and creator, a non-member gets nothing, and an unknown kind raises.
- [x] 4.5 Change `deployment/powersync/sync-config.yaml` to `uuid AS id, id AS nid` for the three tables; verify with `src/lib/powersync/streams.server.test.ts` updated to pin the new select.
- [x] 4.6 Check every PowerSync read of areas, blocks and routes joins on `nid`, not `id`, and add `uuid` to their DTOs; verify with a browser test on a row whose `id` is a uuid.
- [x] 4.7 Verify on the local PowerSync stack that a reload with a queued `routes.update` (serial args) still uploads and confirms.
  - Driven: a rename queued with the page offline (`id: "4"`, serial args) survived a reload, then uploaded once online and the server row took the new name.

## 5. Args name a row by number or device id (commit 5)

- [x] 5.1 Add `areaWhere`, `blockWhere`, `routeWhere`, `ascentWhere` (serial or uuid) and use them in the load closures of the update, delete and restore handlers; verify with server tests, including a uuid from another region refused as not found.
  - Apply note (P19): a uuid with no row gives the same 404 and `*_notFound` key as a row outside the caller's region.
  - Applied as one `byIdOrUuid(table, id)` in `$lib/remote/require.server`, not four `*Where` helpers.
- [x] 5.2 Widen the target id of `update` and `restore` in `area|block|route/dto.ts`, and give areas, blocks, routes and ascents their own delete args extending `removableIdArgs` with the widened `id`, leaving `topos.delete` on `removableIdArgs`; verify `queueable.contract.json` and its test take the widened shapes and `topos.delete`'s schema is unchanged.
  - Apply note (P18): widen with `z.union([stringToInt, z.uuid()])`; stored intents hold numeric strings today.
  - Apply note (P32): the contract JSON holds one shape per name; storing both shapes needs a format change.
  - Applied: a name maps to one shape or a list of them; the uuid shapes of the four updates are pinned.
- [x] 5.3 Add an optional `uuid` to the three `create` schemas and widen their parent fields; make the creates insert `onConflictDoNothing` on `uuid`, answering a repeat by the same caller with the existing row and refusing a retired uuid; verify with server tests that a create sent twice makes one row and one event, and that another user's or a retired uuid is refused as not found.
  - Apply note (P23): tabs from before the deploy send no uuid.
- [x] 5.4 Widen `ascents.create` `routeId`, `topos.saveLines` `routeFk` and `favorites.set` `entityId`; verify with server tests naming a route by uuid.
- [x] 5.5 Key topo fingerprints (`topo/fingerprint.ts`) by route uuid; on the server accept a `was` or `known` matching either keying and resolve `wasLines` and `touched` keys given as serials or uuids; verify with a test that a save made before and after the route uploaded hash alike, and that the stored `topos.saveLines` intent in `queueable.contract.json` (empty `known`, serial-keyed `was`) still applies.
  - Applied at the edges: the editor keeps its routes by device serial and its basis as lines; `keyedByUuid` (`topo/fingerprint.ts`) keys the save by uuid in `saveTopoLines`, and the queue entry resolves uuids back to serials.
- [x] 5.6 Verify with a server test that an update naming a create's uuid within the fold window folds into the create's event.

## 6. Pages by device id (commit 6)

- [x] 6.1 Let `entityHref` accept a uuid and add one param parse helper (serial, uuid, or a negative device `nid` mapped to its uuid through `queued_rows`); record the device `nid` in `queued_rows`; verify with unit tests for all three forms, before and after upload.
  - Apply note (P50): `uploadAll` clears non-dropped `queued_rows` when the queue drains (`queue.ts:265`), before the checkpoint replaces negative `nid`s; map a negative `nid` by reading the device row (`select id from <table> where nid = ?`), or replace a negative-`nid` URL with the uuid URL at once.
  - Applied the second way: `rowNid` (`entities/deviceId.svelte.ts`) forwards a negative-`nid` URL to the uuid URL, so `queued_rows` records no `nid`.
- [x] 6.2 Use the helper in every `[id]` page and the `(map)` layout guard design decision 3 lists, including each `Form` `waitFor` parent read; verify by opening each page by uuid and by negative `nid` offline, and by following the delete redirect of an offline block under an offline sector and a route page's back link.
  - Apply note (P51): the `(map)/+layout.svelte` reads at :134, :225, :269 compare against explore data keyed by `nid`, so they need uuid to `nid`.
  - Apply note (P52): `forms/gate/editSession.svelte.ts:29,32` keys `subjectKey` and `serverWait` on the raw `page.params.id`; normalise it, so a kept refusal is still found after the redirect to the numbered URL.
  - Apply note (P27): lists link with `entityHref(kind, dto.uuid)` for a row with a negative `nid`.
  - Driven: area, block and route pages opened by uuid right after an offline create and by negative `nid` from a list, at 375x667 and 1280x800. Found and fixed: the pending lookup's NaN reached SQL and failed the page for the session (`psResource` and `treeList` now skip a NaN key).
- [x] 6.3 Forward a device-id page to its numbered URL with `redirectTo` (replace) once its `nid` is positive; verify by driving a block made offline through its upload and checking the history has no device-id entry.
  - Implemented with 6.2 in `rowNid`; the drives of 6.2 and 6.3 run with 4.7 on the throwaway PowerSync stack.
  - Driven: a block made offline forwarded from its uuid URL to `/blocks/3` once uploaded, replacing the entry.

## 7. Area create offline (commit 7)

- [x] 7.1 Add `areaCreateQueue` (apply with `deviceNid()`, creates, refersTo parent, subject, describe) and list `areas.create` in `queueable.ts`; verify with a browser test that the optimistic row shows under its parent and a second send applies once.
  - Apply note: no `subject` on a create: `upload` sends anything with a subject as an edit before the create branch, which would skip the drop. Edits of an offline row name it in `refersTo` instead (`editEntry`). The second send is covered server side (`rowByUuid.server.test.ts`).
- [x] 7.2 Route the add-area form through `writes.ts` so it finishes offline with `form_savedOnDevice`; verify by driving airplane mode at 375x667 and 1280x800.
  - Code done: a queued write keeps a fixed `redirectTo`, so the form lands on `/areas/<uuid>`; a pending area carries `NotUploadedBadge` in its parent's list. The drive runs with 4.7 on the throwaway PowerSync stack.
  - Driven: the add-area form finished offline with `form_savedOnDevice` at 375x667 and 1280x800.

## 8. Block create offline (commit 8)

- [x] 8.1 Add `blockCreateQueue` and list `blocks.create`; children of an offline area carry its negative `nid`; verify with a browser test of a block under a sector made offline.
  - Apply note (P36): the optimistic block needs `order`; read `block/order.ts` first.
  - Applied: `order` is the live sibling count, as `createBlockRow`; the area's type follows its children through `refreshDeviceAreaType` (area creates too). Tested in `queue.creates.server.test.ts` (server project: a real PowerSync file, not a browser).
- [x] 8.2 Route `BlockForm`'s create through the queue; verify by driving a block added offline under an uploaded sector and under an offline sector.
  - Code done: `blockActionSchema.areaId` widened to a serial or uuid (`rowRef` names an offline sector); a pending block carries `NotUploadedBadge` in `BlocksList`. The drive runs with 4.7 on the throwaway PowerSync stack.
  - Driven: blocks added offline under an offline sector and under an uploaded one.

## 9. Route create offline, with ascents and topo lines on it (commit 9)

- [x] 9.1 Add `routeCreateQueue` and list `routes.create`; verify with a browser test.
  - Apply note (P36): the optimistic route needs `area_ids`.
  - Applied: `area_fks` / `area_ids` walk the device's area chain (negative nids for offline areas), and the user grade and rating start from the route's own, as `recalcUserGradeAndRating`. A queued create answers with its device nid, so the topo editor's quick add selects it offline too.
- [x] 9.2 Route the add-route form through the queue, with its media field following "A write with photos attached is not queued"; verify by driving the form offline with and without a photo attached.
  - Code done: photos attached send `direct`; a pending route carries `NotUploadedBadge` in `RouteRow` (`pending` moved from `RouteDetail` to `RouteListItem`). The drive runs with 4.7 on the throwaway PowerSync stack.
  - Driven: a route added offline on an offline block. The photo case shows Add held with `queued_afterUpload`.
- [x] 9.3 Let `ascentQueue` and `topoLinesQueue` name an offline route through `refersTo`; verify with browser tests for the "Building a sector offline" and "A topo line for a route added offline" scenarios.
  - Applied with one `deviceRefs` helper for every `refersTo`; the upload-level test is `a sector built offline` in `queue.creates.server.test.ts`.
- [x] 9.4 Verify on the throwaway stack that a whole offline subtree (sector, block, route, ascent) uploads in order and the server holds it.
  - Driven: an offline sector, block and route uploaded in order and the server holds them under their device uuids.

## 10. Deletes, restores and ascent delete (commit 10)

- [x] 10.1 Add delete entries for areas, blocks and routes, keyed by the row's uuid, and list them; verify with a browser test that a delete shows at once and is sent once online.
  - Apply note (P24): `removableIdArgs` carries `removal`; the queued delete refuses it, since moderator removal stays online.
  - Applied: deleted rows never sync, so the delete entry moves the row and what goes with it into the local-only `removed_rows` and the restore entry puts them back (`entities/deviceRemoval.ts`); the checkpoint replaces both with the server's copy. A delete with `removal` goes `direct`. A queued delete hands the Undo toast a soft restore by uuid (`undoOfQueued`); a tried delete's Undo is 10.3.
- [x] 10.2 Add restore entries for the three and list them; verify with server tests that a restore of a live row answers as standing for areas, blocks and routes.
  - The live-row guards in the soft restores (`restoreBlockRow` and `softRestoreBlock`) are redundant with each other: only removing both goes red.
- [x] 10.3 Add the tried mark to deletes and limit the skip at `queue.ts:249` to never-tried deletes; verify with browser tests for Undo before send and for a lost answer followed by Undo.
  - Applied: the tried mark is a `queued_rows` row under the delete's write id. A queued result carries `writeId`; `withUndo` resolves the Undo through `undoSnapshot` (`powersync/undo.ts`): the kept answer's snapshot, else a wait for a tried delete's answer, else the soft restore by uuid that cancels the pair. `db.svelte.ts` provides it to the toast (`provideQueuedUndo`), so the toast imports no device code. Tested in `undo.server.test.ts` on a real PowerSync file.
- [x] 10.4 Pin a delete's applied answer while its Undo toast is open, exempt from the 60 s prune, released when the toast closes; verify with a browser test that Undo five minutes after the answer restores.
  - Apply note (P29): `write_outcomes` persists; clear pins on app start.
  - Applied as the local-only `undo_pins` (a pin exists before its answer does); the prune skips pinned ids, the toast's close releases, and the open clears them.
- [x] 10.5 Carry `uuid` in the hard-delete snapshot and restore schemas, write it back on hard restore, and map the triggers' custom SQLSTATE to not found in the create and restore handlers; verify with server tests that a hard-deleted then restored block keeps its uuid, a create with a retired uuid is refused as not found, and a restore claiming another row's retired uuid is refused as not found.
  - Apply note: the snapshot and restore half landed with group 4 (the new column made undo mint a new uuid, caught by `restoreFidelity.remote.test.ts`); the SQLSTATE mapping remains.
  - Applied: the creates mapped `GU001` with group 5; the three hard restores now `.catch(refuseRetired(...))` on their insert. Tested in `rowByUuid.server.test.ts`.
- [x] 10.6 Verify with a server test through the region delete handler that a create naming a uuid of a deleted region's block or ascent is refused afterwards (the triggers do the retiring; no handler code).
  - Apply note (P48): the region delete removes ascents at `region/delete.server.ts:76`, routes, blocks and areas at :88-95.
- [x] 10.7 Make a delete of an already soft-deleted row, or of a uuid `retired_uuid_owner` answers for, answer as applied after the usual region and permission gate on the returned region and creator; verify with server tests that a delete sent after its write id expired applies once for the creator, and that a non-member and a member without delete rights get not found.
  - Applied as `deletedBefore` (`remote/require.server.ts`), run first by the area, block and route delete handlers, skipped for a removal (a moderation removal of a row already gone still refuses). `softDeletedParent.server.test.ts`'s second delete now answers applied; its no-second-cascade check stays.
- [x] 10.8 Show the Undo button pending while the delete's answer is outstanding; verify by driving with the network throttled.
  - Applied: the Toaster renders its own action button (zag's dismisses on click): it marks the toast pending, holds it open, awaits the action, then dismisses (`Toaster.svelte.test.ts`). The throttled drive is pending with the other drives.
  - Driven: with the route's row locked in Postgres, Undo showed disabled with a spinner (`aria-busy`) until the lock released, then restored the route.
- [x] 10.9 Add `ascentDeleteQueue` and list `ascents.delete`, keeping the confirm dialog, and allow deleting an ascent not uploaded yet (named by uuid), deduped as 10.7; verify with browser tests for an uploaded and a not-uploaded ascent, and a server test that an ascent delete sent after its write id expired applies once.
  - Apply note (P28): `ascentQueue` needs a `creates` hook for the pair-drop.
  - Applied: `ascentDeleteQueue = deleteEntry('ascents')`; a not-uploaded row shows Delete behind the same dialog and sends its uuid. The handler dedupes through `deletedBefore` with `canEditAscent`. Tested in `AscentRow.svelte.test.ts`, `queue.deletes.server.test.ts` and `rowByUuid.server.test.ts`.

## 11. Favorites in the queue (commit 11)

- [x] 11.1 Add `favoriteQueue` (apply inserts or deletes the local `favorites` row as `reactionQueue` does, keyed on the entity, refersTo a device-id entity) and list `favorites.set`; verify with browser tests for an uploaded route and a route made offline, a re-tap offline, and that a favorite of a refused route is refused with it.
  - Apply note (P26, P58): `sync/shell` and `sync/mutations` used saving a favorite as their direct-write example; the `sync/mutations` delta swaps in a photo's visibility; the `sync/shell` 401 scenarios still hold for a queued favorite and stay.
  - Apply note (P67): favorites sync `id AS nid`, so the server row's id is its serial; keep the optimistic id apart from serials (a text id, see P71; `nid` from `deviceNid()` as comments do), and unsave by user and entity, not by that id.
  - Apply note (P71): PowerSync ids are text, so build the local favorite's id from kind and entity id or uuid (for example `favorite:route:<uuid>`); a number derived from a uuid can collide with another entity's.
  - Apply note (P78): once `apply` writes the local row, the read and `saveCount` show the tap; drop the `createWanted` overlay, the `unsynced` count sum and the stale Zero comment on `pending` from `favorite/save.svelte.ts` (emoji taps need none either). `createWanted` stays for `ShareSheet` and `SettingSwitch`.
  - Applied: `favorite/queue.ts`; `saveFavorite` names a negative nid by its uuid; `createSaveState` reads the device row alone. `write.test`, `engine.svelte.test` and `source.svelte.test` use `files.setVisibility` as their direct write. Tested in `queue.favorites.server.test.ts` (PowerSync file, so server project), `save.svelte.test.ts`, `writes.test.ts`.

## 12. Offline subtree drop (commit 12)

- [x] 12.1 Walk `refersTo` transitively when a delete removes a row made offline, dropping the subtree only when none of it was tried; verify with browser tests for the three subtree scenarios, including across a reload.
  - Applied: a delete entry with `cascades` (area, block, route, ascent) drops its row's create even with dependents; a create skipped under a dropped row is marked dropped under the same root uuid; an Undo after the decision sends the root, then the rest parents first (`sendDroppedUnder`), refusing unsent what sits under a refusal. Comment deletes keep the old rule. Tested in `queue.deletes.server.test.ts` (PowerSync file, server project); a reload is a second uploader over the same file. Queued edits and favorites of a dropped row are not brought back by an Undo.

## 13. Refused group: keep, reopen, requeue (commit 13)

- [x] 13.1 Keep a refused create's dependents unchanged under its outcome in `write_outcomes`; verify with a browser test that they survive a reload.
  - Applied: already so (dependents are kept with their args under the root's id, refused rows are never pruned); pinned across `reopen()` in `queue.creates.server.test.ts`.
- [x] 13.2 Show the group in `WriteOutcomes` / `ReviewLine` as `queued_subjectCreate` with the dependents line and Open, Copy, Discard with Undo; verify in Storybook stories and by driving.
  - Applied: `keepsGroup` on the area, block and route create entries gives the refusal `dependents`; the notice says "not added", counts them, and offers Open, Copy and Discard (with Undo). Tested in `WriteOutcomes.svelte.test.ts`; story "Refused sector with its blocks". Viewing the story and the drive are pending with the other drives.
  - Driven: a refused block create showed its notice with Open and Discard; a refused group with dependents is covered by its story only.
- [x] 13.3 Open fills the root's add form from its args and field errors; saving requeues the root under the same uuid, then the dependents in order; verify with a browser test for "A sector refused for its name" and "Saved again".
  - Applied: the area, block and route create entries reopen their add form (a block's pin in `lat`/`long`); `reopenCreate` (`WriteOutcomes/kept.ts`) seeds it from the kept args under the same uuid and marks the refused field after the seed; saving queues the create, then `requeueGroup` queues the kept writes again parents first and clears the notice. Tested in `queue.creates.server.test.ts` ("saved again", reopen hrefs) and `kept.test.ts`; the form drive is pending with the other drives. `?restore` is read at mount, so a cold reload of the reopened form before the refusals are read opens it empty.

## 14. Parent refusals and the picker (commit 14)

- [x] 14.1 Return typed refusals for a parent that holds the other kind or was merged (`area/permissions.ts`, `area/guards.server.ts`, block and route save); verify with server tests per case and that a create never follows `merged_into`.
  - Applied: `goneParent` (`area/guards.server.ts`) answers a parent not found live with `areas_parentMerged` / `blocks_merged` (both names) when it was merged, never following `merged_into`; an editor adding to the other kind gets `areas_parentHoldsBlocks` / `areas_parentHoldsAreas` instead of `form_noPermission`. Each names the parent field (`parentFk`, `areaId`, `blockId`). Tested in `softDeletedParent.server.test.ts`, asserting nothing is created in either place.
- [x] 14.2 Add the parentless `/blocks/add` and `/routes/add` routes and the "Belongs to" row with the `GuidebookPicker` / `MovePanel` picker, used for `/areas/add` too when reopened; verify by driving each parent case at 375x667 and 1280x800.
  - Code applied, box open until driven: a parent refusal (its field is the parent's) reopens at `/areas/add`, or the new `/blocks/add` and `/routes/add` (`ReopenParentless`), with a "Belongs to" row (`BelongsTo`) over `MoveSheet` in pick mode ("Add to {name}"); picking a place opens the parented add form with `?restore`, which reseeds it there (the page's parent wins over the kept one). Region: the parent's from the device, else the first the person may edit in (shortcut, no region select yet). Tested: reopen hrefs in `queue.creates.server.test.ts`, the parent split in `kept.test.ts`.
  - Driven: a block refused for a deleted parent reopened at `/blocks/add`, picked Desk Sector, saved under its uuid at 375x667. Found and fixed: the picker title read `“”` for an unnamed block.

## 15. Actions that wait for the server copy (commit 15)

- [x] 15.1 Add the `uploaded(row)` predicate (a positive `nid`); verify with a unit test.
  - Applied: `uploaded(row)` in `entities/deviceId.svelte.ts`, tested in `deviceId.test.ts`.
- [x] 15.2 Disable move, merge, reorder, share, report, photo and topo entries with `queued_afterUpload` while it is false; verify by driving a block made offline.
  - Code applied, box open until driven: `waiting` on `RestructureRows` (Move, Merge), `ReportRow`, `ShareButton` (through `EntityTools`), `MediaGrid` (route photos), reorder and the topo editor rows; each shows `queued_afterUpload`. Delete, edit, pin move and a route's line edit stay, being queued. A disabled `MenuRow` link renders as a button. Tested in `RestructureRows.svelte.test.ts`.
  - Driven: on a block made offline, Edit topos, Move, Merge and Share held with `queued_afterUpload`, photos on a route too. Found and fixed: the page's own Add topos link was not held.

## 16. Offline bar and upload pill (commits 16 and 17)

- [x] 16.1 Replace `status_offline` in the status choice (`statusBar.ts`) with `status_offlineSaved` and `status_offlineQueued` (count outside `READ_STATE`) and drop the unused `status_offline` key; verify with `statusBar` unit tests.
  - Applied: `resolveStatus` takes `Queued` (`{ canPrompt, count, installed }`); offline says `status_offlineSaved`, or `status_offlineQueued` with the count of queued changes (`queuedCount()`, read marks aside, counted off `ps_crud`, whose watch fires for every enqueue and send). `status_offline` removed. Tested in `statusBar.test.ts`; stories added.
- [x] 16.2 Add `status_keepQueued` with Install when not installed and writes are queued; verify with unit tests for installed and not installed.
  - Apply note (P31): `Status.action` allows only `'reload'`; add an install kind.
  - Applied: a tab not installed with changes queued adds `status_keepQueued`, with Install (`install_cta`, `promptInstall`) when the browser holds a prompt. Tested in `statusBar.test.ts`.
- [x] 16.3 Offer `queued_uploading` through `pillSurface()` while a drain of 3 or more runs; verify with a browser test for 1 and 40 queued writes.
  - Apply note (P31, P62): reuse `PillOffer`'s `{ kind: 'status'; label }` (`state/pill.svelte.ts:21`); no new kind.
  - Applied: every `PillHost` offers `queued_uploading` into its surface as a `status` while `uploadProgress()` has 3 or more and the device is online; the total is the most queued since the queue was last empty. Tested in `PillHost.svelte.test.ts` (1 and 40). The progress arithmetic in `db.svelte.ts` is checked by the drive only.

## 17. i18n

- [x] 17.1 Each key lands in the commit whose UI first uses it (groups 13 to 16). Add every key from design decision 12 to `messages/en.json` and `messages/de.json` through `/add-i18n-keys`, sorted, no em-dashes; verify `npm run check` and that each key has a caller.
  - Applied: each key landed with its UI and now matches decision 12's names and wording; `blocks_merged`, `moves_addTopLevel` and `moves_titleBelongs` were added for the route parent and the picker. Every one has a caller in both locales. Not added, having no UI that uses them: `queued_reopenCreate` and `queued_reopenPick` (the reopened form shows the refusal on its field or the "Belongs to" row), `queued_dependentsUpload`, `common_change` (the row stays tappable).

## 18. Docs

- [x] 18.1 Update `CONTEXT.md` and the AGENTS.md write rule: creates, deletes and restores of areas, blocks and routes, ascent delete and favorites are queueable; verify that every name in the rule appears in `queueable.ts` and the reverse.
  - Applied: AGENTS.md lists what queues and the device uuids and delete dedupe; CONTEXT.md's **intent** and **refusal** add the subtree drop and the kept group. Checked against every name in `queueable.ts`.

## 19. Verification sweep

- [x] 19.1 Over the touched paths: `npx prettier --write`, `npx eslint`, `npx vitest run --project server` and `--project browser`, the typecheck, `npm run lint:unused`, `lint:duplication`, `lint:health`; verify all green.
- [x] 19.2 Drive the app offline and back online at 375x667 and 1280x800: build a sector offline, edit, delete and undo, a refused create reopened and saved, the bar and pill.
  - Driven: at 375x667 and 1280x800: an offline sector, block and route, delete and Undo, a refused create reopened and saved, the bar in both wordings and the upload pill. Found and fixed: the pill showed on every mounted surface.
- [x] 19.3 Run the PowerSync upgrade checklist from AGENTS.md on the local stack for the sync config change (connect, reload, offline/online, queued write confirms, checkpoint-request 200).
  - Driven: connect, reload, offline and online, queued writes confirmed, and `POST /sync/checkpoint-request` answered 200 in the service log.

## Workflow follow-up

- Archive after review; close #1242 through the issue-sync gate.
