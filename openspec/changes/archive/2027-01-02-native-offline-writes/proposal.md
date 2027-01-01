# Queue creating, deleting and restoring in the native app

## Why

The owner decided that the native app has full parity with the PWA: what works offline there works offline in the
app. The PWA queues creating, deleting and restoring an area, a block and a route on the device
(`apps/web/src/lib/sync/powersync/queue/contract/queueable.ts`, main spec `sync/offline-writes`). The queue itself is
in `packages/shared/src/queue/`, but these nine queue entries live in `apps/web`, so the native app cannot queue them.
The native forms that add an area, a block or a route, and the deletions, wait for this.

## What Changes

- The queue entries `areas.create`, `areas.delete`, `areas.restore`, `blocks.create`, `blocks.delete`,
  `blocks.restore`, `routes.create`, `routes.delete` and `routes.restore` move from `apps/web` to `packages/shared`,
  beside the edit entries, and join `sharedQueueable`. The native list `nativeQueueable` spreads it and so holds them.
- What they call moves with them: the args schemas `createAreaSchema`, `createBlockSchema` and `createRouteSchema`,
  the fields `rowId` and `deviceUuid`, `areaChain`, and `areaToken` with `areaIdsOf`.
- The PWA's own list keeps only the eleven entries that have not moved yet. Its names, args and optimistic rows do
  not change.

Nothing is client-breaking: no URL, remote function, mutator name, args shape or `manifest.id` changes. The server
accepts exactly what it accepted before.

## Non-goals

- Any screen, form or button in the native app.
- Moving, reordering, the pin, merging and the topo writes: they are the second half, issue 2013.
- Native paths for `reopen`, and "Open" on a refused create in the app. Each comes with its form.
- The direct save for writes that are online only in the PWA (issue 1992).
- Recording a first native build at a mutator: no native build calls these writes yet. The form that first calls
  one records it.
- Any change to what the server accepts.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sync/native-client`: the native app can queue creating, deleting and restoring an area, a block and a route.

## Impact

- `packages/shared/src/entities/guidebook/{area,block,route}/`: `schema.ts`, `queue.ts`, and new `area/areaIds.ts`
  and `area/chain.ts`
- `packages/shared/src/forms/fields.ts`, `packages/shared/src/queue/queueable.ts`
- `apps/web/src/lib/entities/guidebook/{area,block,route}/`: `write/queue.ts`, `model/dto.ts`, and the importers of
  the moved names
- `apps/web/src/lib/entities/device/`, `apps/web/src/lib/components/forms/validation/schemas.ts`,
  `apps/web/src/lib/sync/powersync/queue/`
- No table, route or synced stream changes.
