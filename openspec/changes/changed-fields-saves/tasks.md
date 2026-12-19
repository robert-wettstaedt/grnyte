# Tasks

Tests are written red first, one slice at a time, and only at these seams:

1. The server mutator, called as `/api/sync/mutate` calls it (`region/mutators.server.test.ts`,
   `mapLayers.server.test.ts`, `topo/lines.server.test.ts`, `topo/topos.server.test.ts`, the entity `*.server.test.ts`):
   decision-table rows, resends, refusals and their fields, permission order.
2. The device queue: an intent queued, sent, and device rows compared with the server's (`powersync/parity.test.ts`,
   `queue.*.server.test.ts`).
3. The topo editor state: the save it builds and the restore of a refused save (`topo/editor.svelte.test.ts`).
4. `sameLayer` and its canonical text (`region/settings.test.ts`).

Not tested in the loop: `LayerForm` and the region name form (no page component tests; covered by
`e2e/form-seeding.spec.ts` and the drive in 8.3), and `queueable.contract.server.test.ts` and the rename (existing
tests updated, none added). Seams 1 and 2 run on the throwaway Postgres (`ci/local.sh`), never the shared dev DB.

One commit per group 1 to 7, in order, each passing the suites on its own: its tests, its `queueable.contract.json`
shapes, its i18n removals and the rule text it makes true go in the same commit. Group 8 checks the finished branch.

## 1. "Clash" becomes "conflict" (first commit, no behaviour change)

- [x] 1.1 Rename `fieldEdit`'s `clashes` to `conflicting` in `src/lib/forms/was.ts` and every caller (`area`, `block`,
  `route`, `ascent` `save.server.ts`, `merge/pair.server.ts`); verify `git grep -n -w "clashes\|clashed" -- src/lib/forms/was.ts src/lib/entities/*/save.server.ts src/lib/entities/merge | grep -v "Name clashes"` is empty and the server vitest project passes
- [x] 1.2 Rename the refused-edit "clash" in the remaining comments, locals and components listed in design decision 1
  (`conflicts.svelte.ts`, `store.svelte.ts:178`, `editSession`, `ConflictNote`, `ConflictFrame`, `FieldWrapper`, `ConflictStrip`,
  `TopoEditorStage`, `localTables.ts`, `powersync/queue.ts`, `serverMutator.server.ts`, `topo/edit.server.ts`,
  `BlockForm`, `AscentFormFields`, `BlockEditor`, the topo edit page) and `BlockGeolocationField`'s `clash` prop to
  `conflictView` with its fixture and `BlockFormFields`; verify svelte-check passes
- [x] 1.3 Rename "clash" in test names, identifiers (`pinClash`, `restorePinClash`, `lineClash`, `clash()`) and
  fixtures (`__area_clash_*__`, `__route_clash_*__`, `__block_clash_*__`); replace the vacuous `queryByText(/clashed/)`
  in `blocks/[id]/topos/edit/page.svelte.test.ts` with an assertion on the shown copy and see it red once by breaking
  that copy; verify the browser and server vitest projects pass
- [x] 1.4 Reword `openspec/specs/sync/offline-edits/spec.md` lines with "clashing"/"clashed" to "conflicting"/
  "conflicted", and add "conflict" (with "clash" as the word to avoid) to CONTEXT.md; verify
  `git grep -n -i clash -- src e2e openspec/specs` shows only the collision-sense uses named in design decision 1

## 2. `was` required on edits; `known` retires

- [ ] 2.1 Make `was` required in `updateAreaSchema` and `updateAscentSchema`, and drop `was ?? stored` in their
  handlers; add a server test that a write without `was` is refused by validation and writes nothing, seen red by
  restoring `z.optional`
- [ ] 2.2 Make `was` required in `updateRouteSchema`, remove `known` and the `routeListsFingerprint` branch from
  `route/save.server.ts`, the route form and `routeListsFingerprint` itself, and drop `known` from the stored
  `routes.update` shapes in `queueable.contract.json`; verify the route mutator and form tests
  pass and a write without `was` is refused (seen red)
  - Apply note: delete `route/fingerprint.ts` and `route/fingerprint.test.ts` whole (`FingerprintClimber` has no other
    user), and drop the `routeListsFingerprint` mentions in `e2e/fixtures.ts` (:34, :303).
- [ ] 2.3 Make `was` required in `updateBlockSchema` and `nullable`-required in `setBlockGeolocationSchema`, remove
  `known` (also from the stored `blocks.update` shapes in `queueable.contract.json`), the `blocks_locationStale` branch and the unconditional write in `block/geolocation.server.ts:97`; verify
  block save and location tests pass, including a location set with `was: null` onto a block that gained a pin (refused)
  - Apply note: drop the old-tab comment at `block/save.server.ts:141-142`.
- [ ] 2.4 i18n: remove `routes_listsStale` and `blocks_locationStale` from `messages/en.json` and `messages/de.json`;
  verify `git grep -n "listsStale\|locationStale" -- src messages` is empty and `npm run lint:unused` passes

## 3. `was` required on moves, merges and reorders

- [ ] 3.1 Make `was` required in the area, block and route move schemas and in `movedFirst`; verify each move test
  and a move without `was` refused (seen red)
- [ ] 3.2 Make `was` required in the area, block and route merge schemas and in `refuseChangedSurvivor` /
  `refuseNewConflicts`, and replace the stored `areas.merge`, `blocks.merge` and `routes.merge` shapes without `was` in
  `queueable.contract.json`; verify merge tests and `queueable.contract.server.test.ts` pass and a merge without `was`
  is refused (seen red)
- [ ] 3.3 Make `was` required in the block and topo reorder schemas and in `orderChanged`, and replace the stored
  `topos.reorder` and `blocks.reorder` shapes without `was` in `queueable.contract.json`; verify reorder tests and
  `queueable.contract.server.test.ts` pass and a reorder without `was` is refused (seen red)
- [ ] 3.4 Make `topoLines` required and remove `knownTopoLines` from the route move and merge schemas,
  `knownOffBlockLines`, `MergeSheet.svelte` and `GuidebookPicker/moves.ts` (the Undo sends
  `offBlockLinesFingerprint([])`), and update the stored shapes carrying `knownTopoLines` or `known` in
  `queueable.contract.json`; verify a route move and merge that would delete an off-block line drawn meanwhile is
  refused, a move Undo applies, and `queueable.contract.server.test.ts` passes

## 4. Region name

- [ ] 4.1 `regions.update` takes `was: { name }`; `updateRegionRow` runs `fieldEdit` after `canEditRegion` and refuses
  a conflict with `by: null`; add server tests for a conflict, a resend (stored equals new) and a different-member
  rename, each seen red
- [ ] 4.2 The name page submits `wasOf(seed, values, ['name'])` and shows the conflict note and Mine | Theirs on the
  name field through the conflicts store; add a page test that a refused save keeps the typed name and Mine resaves
  over the stored one (seen red)

## 5. One map layer per save

- [ ] 5.1 Add `sameLayer` to `region/settings.ts` (the per-layer canonical tuple) with a test that a stored layer
  round-trips through `toLayerForm` and the schema and still compares equal, including template layers
  - Apply note: also export the canonical text (or a fingerprint over the canonical tuples) that `sameLayer` compares,
    since `seedFollowingRows` in task 5.3 needs a string key, not a comparator.
- [ ] 5.2 Reshape `regionMapLayersSchema` to `{ id, was, layer }` (`layer` through `mapLayerSchema`, `was` through the
  exported stored shape) and rewrite `updateRegionMapLayersRow` by design decision 4's table, passing `refuseWithField`
  from `region/mutators.server.ts`; add server tests for each table row, another admin's change to a different layer
  surviving, a duplicate address refused on the address field, a forged layer with an invalid address refused, and a
  stored layer the form would refuse still removable; each seen red
  - Apply note: `mapLayerSchema`'s input is the form shape (`toLayerForm` output: url text, zooms and opacity as
    strings), so `layer` is typed by its input, not `MapLayer`; build the form store from the reshaped schema and file
    the duplicate refusal at `layer.url`.
  - Apply note: drop the comments describing `known` and `mapLayersFingerprint` at `region/edit.server.ts:101` and
    `region/settings.server.ts:6`.
- [ ] 5.3 `LayerForm.svelte` seeds `was` from the page's stored layer and submits one layer (Remove sends
  `layer: null`), shows a whole-layer conflict with Mine | Theirs and Theirs as removed when the layer is gone, drops
  the `hiddenInvalid` submit refusal, and keys `seedFollowingRows` on the canonical stored list; remove
  `mapLayersFingerprint` and its uses; update `e2e/form-seeding.spec.ts`'s map-layer assertions (`known`,
  `mapLayers[n].*`) to the new fields; verify by `npm run test:e2e -- e2e/form-seeding.spec.ts` and by driving: a
  layer saves while another stored layer is invalid
  - Apply note: when the conflict comes from an address the admin's own edit also moved to, fill Theirs from the stored
    layer with `mapLayerKey(layer)` and rebase `was` on it, so Mine does not re-add a duplicate the server refuses.
- [ ] 5.4 i18n: remove `regions_mapLayersStale` and add a key for "Removed or address changed" on Theirs, in both
  locales; verify `npm run lint:unused` passes
- [ ] 5.5 Remove `EditKeys`'s `known` prop and its uses (`BlockFormFields`, `RouteFormFields`, `LayerForm`); verify
  svelte-check passes

## 6. Topo lines per line

- [ ] 6.1 Reshape `saveTopoLinesSchema` to `{ topoId, changes }` and rewrite `saveTopoLinesRow` to write only the named
  routes (resend, conflict per route with `lineChanges`, no erase-all loop); add server tests: another member's line
  for a different route on the same photo survives, the same route conflicts, a resend applies once, an erase of a line
  someone else redrew conflicts, a line whose stored text the editor would re-serialise saves; each seen red
  - Apply note: drop the "(design D2)" comment at `topo/dto.ts:72` and the `fallow-ignore-next-line complexity` at
    `topo/edit.server.ts:249`; add one back only if `npm run lint:health` flags the new handler.
- [ ] 6.2 The editor and topo writes build `changes` from `touchedFor`, the captured basis (path text and top type) and
  `savedLinesFor`; `restore` applies a refused save's `changes`; move `EditorSave`, `keyedByUuid`, `keyedByNid` and the
  page's refusal parse to `changes`; remove `topoLinesFingerprint`, `topoLinesWasFingerprint`, `wasLinesFor` and the
  `stale` rebase for `topos_linesStale`, keeping the rebase after a `lines` conflict; verify the editor and topo page
  tests pass
- [ ] 6.3 The `topos.saveLines` queue entry applies per-route upsert or delete on the device and reads `refersTo` from
  `changes`, and its stored shapes in `queueable.contract.json` move to `changes`; verify the device parity test for
  line saves matches the server and `queueable.contract.server.test.ts` passes
- [ ] 6.4 i18n: remove `topos_linesStale` from both locales; verify `npm run lint:unused` passes
- [ ] 6.5 Replace AGENTS.md's fingerprint bullet with the `was` rule from design decision 7 and update the
  `queueable.ts` comment; verify `git grep -n "known\` fingerprint\|REPLACES a list" AGENTS.md` is empty

## 7. Photo delete offline

- [ ] 7.1 `deleteTopoRow` answers applied when the topo is gone and no `removal` is given (404 kept with `removal`);
  add a server test of a resend after the delete applied, seen red
- [ ] 7.2 Add a `topos.delete` queue entry (device delete of the topo and its lines; no `subject`, `removes` or
  `creates`) to `queueable.ts` and its stored shape to `queueable.contract.json`; `deleteTopo` writes direct with
  `removal`; add a parity test and a queue test that a line save queued before the delete is sent first and the photo
  ends deleted with its lines
- [ ] 7.3 The topo editor's Delete photo works offline for an own photo; the removal choice for another member's photo
  shows disabled offline with a connection hint (i18n key in both locales if no existing one fits); verify by a page
  test with the device offline
- [ ] 7.4 Add topo photo deletes to AGENTS.md's queue bullet and CONTEXT.md's intent entry; verify both name it

## 8. Verification sweep

- [ ] 8.1 Over the touched paths: `npx prettier --write`, `npx eslint`, `npx vitest run --project server` and
  `--project browser`, `npm run test:e2e`, and the typecheck (`./node_modules/.bin/svelte-check --tsconfig ./tsconfig.json` beside a
  live server)
- [ ] 8.2 `npm run lint:unused`, `npm run lint:duplication`, `npm run lint:health`; no new baseline entries
- [ ] 8.3 Drive the running app at 375x667 and 1280x800: a route edit beside another member's change to a different
  field, the region name conflict, a map layer saved beside another admin's layer change and a same-layer conflict,
  two routes' lines drawn on one photo from two sessions, and a photo deleted offline and synced
