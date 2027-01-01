# Queue moving, merging, the block order and a block's location in the native app

## Why

The owner decided that the native app has full parity with the PWA: what works offline there works offline in the
app. The PWA queues moving and merging an area, a block and a route, reordering an area's blocks and setting a
block's location on the device (`apps/web/src/lib/sync/powersync/queue/contract/queueable.ts`, main spec
`sync/offline-writes`). The queue itself is in `packages/shared/src/queue/`, but these eight queue entries live in
`apps/web`, so the native app cannot queue them. The native move form (issue 1995) and merge form (issue 2002) wait
for this.

## What Changes

- The queue entries `areas.move`, `areas.merge`, `blocks.move`, `blocks.merge`, `blocks.reorder`,
  `blocks.setGeolocation`, `routes.move` and `routes.merge` move from `apps/web` to `packages/shared`, beside the
  entries that moved before, and join `sharedQueueable`. The native list `nativeQueueable` spreads it and so holds
  them.
- What they call moves with them: the device's moves and merges (`deviceMoves.ts`, `deviceMerges.ts`, `moveNames`
  included), the args schemas of the eight writes, the merge field rules (`merge/model/fields.ts`), and
  `destinationOrder` with `reorderedSlots`.
- The PWA's own list keeps only the three topo entries. Its names, args and optimistic rows do not change.

Nothing is client-breaking: no URL, remote function, mutator name, args shape or `manifest.id` changes. The server
accepts exactly what it accepted before.

## Non-goals

- Any screen, form or button in the native app: issues 1995 and 2002.
- The topo writes `topos.delete`, `topos.reorder` and `topos.saveLines`, and deleting the PWA's own list: issue 2017.
  Issue 2013 named them too; all eleven entries came to about 51 changed files, so the topo writes were split off
  before building.
- What a form proves besides the ids: `topoLines` of `routes.move` and `routes.merge` (`offBlockLinesFingerprint`,
  `moveTopoLines`, `mergeTopoLines`) and `was` of `blocks.reorder` (`orderFingerprint`) are built by web code that
  stays, as is `mergeArgs`, which builds a merge's `values` and `was` over web types. Each moves with the native form that first needs it (issues 1995 and 2002).
- Native paths for `reopen`, and "Open" on a refused move or merge in the app. Each comes with its form.
- The direct save for writes that are online only in the PWA (issue 1992).
- Recording a first native build at a mutator: no native build calls these writes yet. The form that first calls
  one records it.
- Any change to what the server accepts.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sync/native-client`: the native app can queue moving and merging an area, a block and a route, reordering an
  area's blocks and setting a block's location.

## Impact

- `packages/shared/src/entities/device/` (new): `deviceMoves.ts`, `deviceMerges.ts`, `mergeFields.ts`
- `packages/shared/src/entities/guidebook/{area,block,route}/`: `schema.ts`, `queue.ts`, and new `block/order.ts`
- `packages/shared/src/queue/queueable.ts`
- `apps/web/src/lib/entities/guidebook/{area,block,route}/`: `write/queue.ts` (deleted), `model/dto.ts`, and the
  importers of the moved names; `merge/model/fields.ts` (moved) and `block/order/order.ts`
- `apps/web/src/lib/entities/device/`, `apps/web/src/lib/sync/powersync/queue/`
- `apps/web/src/routes/(app)/blocks/[id]/edit/page.svelte.test.ts` (an import), `.fallow-health-baseline.json` (the
  moved file's entry), `CONTEXT.md` (what the web list still adds)
- No table, route or synced stream changes.
