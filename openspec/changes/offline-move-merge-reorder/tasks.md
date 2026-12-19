# Tasks

## Test seams

Tests go only at these seams; each is seen red before its code, one slice at a time, expected values from fixtures or
literals.

1. Server handlers against a real database (`*/move.server.test.ts`, `merge.server.test.ts`, `reorder.server.test.ts`):
   refusals on `was`, applying once, gates before an applied answer, the topo-line fingerprint.
2. The queue uploader through `enqueue` and `createUploader` over `queue.harness` (new `queue.moves.server.test.ts`,
   `queue.merges.server.test.ts`, `queue.reorders.server.test.ts`): send order, `places`, `undoes`, the tried mark.
3. Device `apply` against its server handler on one fixture, comparing every synced table: parity.
4. Pure functions: the slot function in `block/order.ts`, `offBlockLinesFingerprint` in `topo/fingerprint.ts`.
5. The block reorder base: a pure function in `block/order.ts` the order page calls (first drag, arrivals, departures,
   cleared on refusal).
6. The device merge preview against `merge/preview.server.ts` on one fixture.
7. `awaitsServer` in `db.svelte.test.ts`.

Queue internals (`hooks()`, `watchQueued`) are tested only through seams 2 and 7; menu gates by driving.

## 1. No Undo once a route move removed topo lines (commit 1)

- [x] 1.1 Write a failing `route/move.server.test.ts` case: a route move that deletes one off-block line answers `linesRemoved: 1`, one that deletes none answers `0`; verify it fails today.
- [x] 1.2 Return `linesRemoved` from `moveRoutesRow` (`route/move.server.ts`) and widen the `moveRoutes` result type; verify 1.1 passes.
- [x] 1.3 In `GuidebookPicker/moves.ts`, drop Undo from the toast once a route move answered `linesRemoved > 0`; verify with a `moves` unit test (seen red first) and by driving a route move with a topo line at 375x667 and 1280x800.

## 2. Topo-line guard by fingerprint (commit 2)

- [x] 2.1 Write failing server tests in `route/move.server.test.ts` and `route/merge.server.test.ts`: with `topoLines` sent, a redrawn line with an unchanged count refuses and an unchanged set applies; with only `knownTopoLines`, the count still guards; verify they fail today.
- [x] 2.2 Add `offBlockLinesFingerprint` to `topo/fingerprint.ts` (sorted by topo id, route uuid, path; through `forms/fingerprint.ts`); verify a unit test that two lines of one route on two topos hash the same in either input order and differently when a line moves between topos.
- [x] 2.3 Widen `moveRoutesSchema` and `mergeRoutesSchema` with optional `topoLines`, keeping `knownTopoLines` required; hash the rows `linesOffBlock` (`route/move.server.ts:15`) returns and check `topoLines` when present, the count otherwise; verify 2.1 passes.
  - Apply note (R2-G2): `linesOffBlock` returns a WHERE condition (`route/move.server.ts:15-25`), not rows; write the select over `topo_routes` that feeds the hash.
- [x] 2.4 Send `topoLines` beside `knownTopoLines` from `MoveSheet.svelte` and `MergeSheet.svelte`; verify by driving a route move whose line was redrawn in a second tab, refused with `routes_moveTopoLinesChanged`.
- [x] 2.5 Note on the `knownTopoLines` dto comment that clients keep sending it for rollback and native builds until `app_versions.required` passes the last build relying on the count; verify the comment says so.

## 3. Merge preview on the device (commit 3)

- [x] 3.1 Write a failing parity test: the device preview query and `merge/preview.server.ts` give the same counts (ascents, photos, topos, children, topo lines removed) and the same `offBlockLinesFingerprint` for area, block and route merges on one fixture.
- [x] 3.2 Add the device preview query in `src/lib/entities/merge/` over the synced tables; verify 3.1 passes.
- [x] 3.3 Make `MergeSheet.svelte` read the device preview instead of `mergePreview`; verify by driving a block merge in airplane mode, the counts matching the online sheet, at 375x667 and 1280x800.
- [x] 3.4 Remove `merge/preview` from `src/lib/auth/app/v1.ts`, `v1.contract.json` and `src/routes/api/app/v1/merge/preview/+server.ts`, and its cases in `remotes.server.test.ts`; verify the contract test passes and `grep -rn "merge/preview" src` finds nothing.
- [x] 3.5 Mark `mergePreview` in `merge.remote.ts` as kept one release for loaded tabs; verify `npm run lint:unused` passes (fallow-ignore with reason if needed).

## 4. Queue moves (commit 4)

- [x] 4.1 Add the `places` hook to `QueueEntry`, widen `sendEdit` to a set of keys, and have `watchQueued` collect each place's row key (design 3); verify failing-first tests: a refused intent refuses a later intent sharing one place, a later edit with only a `subject` still goes, an intent queued after the refusal goes, and `awaitsServer` is false online for a row whose move is queued.
  - Apply note (G13): key a place by the row's uuid where it has one, so a write naming the uuid and one naming the serial share it.
- [x] 4.2 Add the pure block slot function to `block/order.ts` (moved blocks last, `restoreOrder` first when given, both areas renumbered) and call it from `block/move.server.ts`; verify `order.server.test.ts` and `move.server.test.ts` stay green and a new unit test pins the slots, `restoreOrder` included.
- [x] 4.3 Widen `moveAreasSchema`, `moveBlocksSchema`, `moveRoutesSchema` ids to number or uuid and add optional `was` (row to parent) and `undoes`; resolve ids through `byIdOrUuid` in each move handler; verify server tests: a uuid-named row moves, an unknown uuid is not found.
  - Optional subtract: the four `mutators.ts` files each declare `const waitForServer = async () => {}`; share one while widening their args.
- [x] 4.4 In each move handler, refuse with `*_movedFirst` when a row's stored parent is neither `was` nor the destination, and answer applied with no event when every row already sits under the destination; verify failing-first server tests for both and for a move without `was` behaving as today.
- [x] 4.5 Add `areas.move`, `blocks.move`, `routes.move` queue entries (`apply` per design 4: parent, slots, route chains, area `type`, kept topo lines; `previous` read before writing; `refersTo`, `places`, `describe`, `reopen` to the first row's page) and list them in `queueable.ts`; verify a parity test per move that runs the handler and `apply` on one fixture and compares every synced column, and browser tests: shown at once with `pending`, a refused create refuses the move, a dropped create drops it.
  - Apply note (R2-5): mirror `refreshAreaType` with the existing `refreshDeviceAreaType` (`entities/deviceRemoval.ts:7`), not a new helper.
  - Apply note (G11): add each new name's shape, `was` and `undoes` included, to `queueable.contract.json`; `queueable.contract.server.test.ts:15-17` fails until it is there.
- [x] 4.6 Send `was` from `MoveSheet.svelte` and drop `waiting` from Move in `RestructureRows.svelte`; verify by driving offline: move two routes, a block made offline, and a refused move (moved first in a second tab), at 375x667 and 1280x800.
  - Subtract: drop `waiting` from the Move `MenuRow` only; the prop goes in 7.4.
  - Done in apply: `moveWithUndo` reads uuids and `was` from the device (`moveNames`), not the sheet; the drive runs in the 8.3 sweep.
- [x] 4.7 Add the i18n keys for the move refusal (`areas_movedFirst`, `blocks_movedFirst`, `routes_movedFirst`) and the refusal's `what: 'move'` wording through the add-i18n-keys skill, in en and de; verify `npm run machine-translate` reports nothing missing and no em-dash.
- [x] 4.8 Update AGENTS.md's queueable list and CONTEXT.md's **intent** and **refusal** entries for moves and places; verify the docs name `places` and the moves.

## 5. Undo a move that has not uploaded (commit 5)

- [x] 5.1 Widen the uploader's rule at `queue.ts:299-304` to "an intent without the tried mark and with a later intent that `undoes` it is skipped", and give a move the tried mark when first sent; verify failing-first queue tests: Undo before send skips the move and the server receives no move; Undo after send resends and waits.
  - Apply note (R2-4): a move has no `creates`, `removes` or `restores`, so `upload` delivers it at `queue.ts:277` before the rule at 299-304; add an `undoes` hook to `hooks()` (`queue.ts:244-254`) and a branch before :277.
- [x] 5.2 Return the move's device `previous` through `undoOfQueued`, read it in `moveWithUndo` through `undoSnapshot`, queue the inverse with `undoes`, and have the inverse's `apply` restore the topo lines kept in `removed_rows`; verify by driving offline: a block moved out of slot 3 comes back to slot 3, and a route move with a topo line, undone, then online, still has its line.
  - Subtract: if the inverse move also covers Undo after upload, delete the per-kind restore loops in `moveWithUndo`'s `onUndo` (`GuidebookPicker/moves.ts:28-52`) instead of keeping both.
  - Done in apply: the loops are the inverse (one per kind, now with `undoes` and `was`), so they stay; Undo after an answer that took lines off says so (`moves_undoLinesGone`) and moves nothing. The drive runs in the 8.3 sweep.
- [x] 5.3 Pin the move's answer with `pinAnswer` while the toast is open and keep Undo spinning while tried and unanswered; verify a browser test that Undo waits for a pending answer and then puts the block back.

## 6. Queue block and topo reorders (commit 6)

- [x] 6.1 Widen `reorderBlocksSchema` with uuid ids and optional `was` (fingerprint of the block uuids in order), and the topo reorder schema with a number-or-uuid `blockId` and optional `was` (fingerprint of the topo ids in order); refuse with `blocks_orderChanged` / `topo_orderChanged` on a mismatch, answer applied when the stored order equals the request; verify failing-first `reorder.server.test.ts` and `topo/mutators.server.test.ts` cases, and a reorder without `was` keeping today's fill-in.
  - Apply note (R3-G1): read the stored topo order as `order, id` on the server, matching the device's `order, nid` (`block/resources.svelte.ts:48-49`), and add a tie to the test; `topos.order` defaults to 0, so slots can be shared.
- [x] 6.2 Add `blocks.reorder` and `topos.reorder` queue entries (`apply` renumbering `order` and marking the owning area or block `pending`, `places` of the owner and every listed row, `reopen` to `/areas/<id>/blocks/order` or `/blocks/<id>/topos/edit`) and list them in `queueable.ts` and `queueable.contract.json`; verify a parity test per reorder and browser tests for the device order and for a reorder refused with a refused move into that area.
- [x] 6.3 Send `was` from `areas/[id]/blocks/order/+page.svelte`, hashed over the base order the page keeps (design 1: the stored order at the first drag or sort, updated only by blocks arriving or leaving), and from `blocks/[id]/topos/edit/+page.svelte` over the stored order just before the drop; drop `waiting` from the reorder entry in `AreaActions.svelte:160-166`; verify unit tests that a save which changes the order applies, that a block arriving after the first drag joins the base, and that a reorder synced in after the first drag leaves the base unchanged (seen red with the base taken at save), and by driving offline reorders, an online save refused after a second tab added a block that had not synced, an online save applied that includes a block that synced in while the page was open, and an online save refused after a second tab's reorder synced in mid-arrangement, at 375x667 and 1280x800.
  - Seam 5: the base lives in a pure function in `block/order.ts`, tested there; the page only calls it. `const waiting` in `AreaActions.svelte:44` stays (Share, Report, parking).
  - Apply note (R4-1): a refusal on the page clears `staged` and the base, so the page shows the current order as the spec's refusal scenarios say; check that a second save after the mid-arrangement refusal applies.
  - Done in apply: the base is `orderBase(started, stored)`, a `$derived` over the order snapshotted at the first drag or sort; a move also places its destination, so a refused move into an area refuses a later reorder of it. The drives run in the 8.3 sweep.
- [x] 6.4 Add the i18n keys `blocks_orderChanged`, `topo_orderChanged` and the `what: 'reorder'` wording in en and de; verify no missing key and no em-dash.
- [x] 6.5 Update AGENTS.md's queueable list and CONTEXT.md for reorders; verify the docs name both.

## 7. Queue merges (commit 7)

- [x] 7.1 Widen the three merge schemas with uuid ids and optional `was` (survivor values the patch overwrites); check it with `fieldEdit` after `lockPair` and refuse with `queued_fieldChanged` conflicts; verify failing-first `*/merge.server.test.ts` cases, including a kept value changed meanwhile applying.
- [x] 7.2 Add the applied branch (design 5): source loaded through `requireRow` with `canDelete*`, its deleted row included; survivor through `requireRow` with `canEdit*` and the same region; answer applied when the source's `mergedInto` is the survivor or the survivor's own `mergedInto`, returning before `asPrivileged`; verify failing-first server tests: a resend applies once, a resend after the survivor was merged on applies, a caller without delete rights gets not found, a source merged elsewhere gets not found, and no repoint runs on the applied branch.
  - Apply note (R2-G1, R2-S1, R2-3): load the survivor with its deleted row included too, under the same `canEdit*` and same-region gates, and run the applied branch before `lockPair`, which answers 409 for a deleted row (`repoint.server.ts:208-211`); otherwise the survivor-merged-on resend answers not found.
- [x] 7.3 Add the per-kind device merge repoint (design 4) and `areas.merge`, `blocks.merge`, `routes.merge` queue entries (`apply`, `removeOnDevice` of the childless source, `refersTo`, `places` of source and survivor, `reopen` to the source's page), listed in `queueable.ts` and `queueable.contract.json`; verify a parity test per kind that runs the handler and `apply` on one fixture and compares every synced table, seen red by removing one repoint (two routes drawn on one topo end with one line), and browser tests: survivor patched and lists the source's ascents, source gone, a refused merge restores the source after the queue drains.
  - Apply note (R2-2): the per-kind repoint also covers `routes_to_tags` and `routes_to_first_ascensionists` (`route/merge.server.ts:90-91`), and `favorites`, `events`, `changes` and `notifications` as `repointShared` moves them (`repoint.server.ts:97-107`); the parity test excludes the event and change rows the handler creates with server ids.
- [x] 7.4 Send `was` from `MergeSheet.svelte` and drop `waiting` from Merge in `RestructureRows.svelte`; verify by driving an offline route merge where a climber's ascent stays in their logbook, a merge of a route made offline, and a refused merge, at 375x667 and 1280x800.
  - Subtract: with Merge ungated too, delete `RestructureRows`'s `waiting` prop and its doc comment (`RestructureRows.svelte:19-20, 32, 37, 40`) and the `{waiting}` passed at `BlockActions.svelte:128`, `AreaActions.svelte:171`, `RouteActions.svelte:124`.
- [x] 7.4a Refuse a merge whose source gained a value that conflicts with the survivor's after it was queued and that it does not answer (`refuseNewConflicts`, `merge/pair.server.ts`), for all three kinds; a block merge names its kept location by side (`geolocationFrom`); verify one server test per kind, seen red with the rule removed.
- [x] 7.5 Add the `what: 'merge'` refusal wording in en and de; verify no missing key and no em-dash.
- [x] 7.6 Update AGENTS.md's queueable list and CONTEXT.md for merges; verify the docs name them and that the `x-paths` in `.openspec.yaml` cover every touched path.
  - Done in apply: the gates live once in `merge/pair.server.ts` (`mergePair`, `refuseChangedSurvivor`); a caller who may not delete the source gets `form_noPermission`, as a live merge answers; `was` is a strict per-kind object. The device side is `entities/deviceMerges.ts`, with the parity harness shared in `deviceParity.fixture.ts`; moved tags take the `route_fk-tag_fk` id the sync rules give them. The sheet builds its args with `mergeArgs` (`merge/sides.ts`). Not covered by a parity test: the device repoint of events, changes, notifications, reports and markdown references (the handler's own event rows carry server ids). The refused merge restoring the source after the drain, and the drives, run in the 8.3 sweep.

## 8. Verification sweep

- [x] 8.1 Over the touched paths: `npx prettier --write`, `npx eslint`, `npx vitest run --project server` and `--project browser`, typecheck (`./node_modules/.bin/svelte-check --tsconfig ./tsconfig.json` beside a live server), `npm run lint:unused`, `lint:duplication`, `lint:health`; verify all pass.
- [x] 8.2 `npm run test:mutation -- --mutate` on `queue.ts`'s upload path and `test:mutation:server` on the move, merge and reorder handlers; verify the survivor list is empty or each survivor is explained.
- [x] 8.3 Drive the whole flow on the local PowerSync stack at 375x667 and 1280x800: offline move, reorder and merge, back online, each applied once; a refusal of each with its notice and Open; the service log shows `POST /sync/checkpoint-request` answered 200.
  - Apply note: 8.2 survivors are either covered by tests added here, equivalent, unreachable from the picker,
    or artifacts of Stryker running a stateful parity test alone (killed when the whole file runs). Left open: the device
    repoint of events, changes, notifications, reports and markdown refs (no parity: the server writes its own events),
    and `upload` answering true for a held or skipped intent (fires only the `applied` callback).

## Workflow follow-up

- Remove the `mergePreview` remote and `merge/preview.server.ts` one release after this change deploys.
- Stop sending `knownTopoLines` from the web once no supported server needs it.
- Run the issue-sync gate, then archive the change once reviewed and merged.
