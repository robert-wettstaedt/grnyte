# Tasks

## 1. Shared helpers

- [x] 1.1 Move `rowId` and `deviceUuid` into `packages/shared/src/forms/fields.ts`; the web `schemas.ts` re-exports `rowId` only
- [x] 1.2 Create `packages/shared/src/entities/guidebook/area/areaIds.ts` with `areaToken` and `areaIdsOf`, delete the web `area/model/areaIds.ts`, and point its importers (`e2e/fixtures.ts` included) at shared
- [x] 1.3 Create `packages/shared/src/entities/guidebook/area/chain.ts` with `areaChain`, typed with `@powersync/common`; the web `deviceMoves.ts` imports it
  - Apply note: the `areaChain` in `area/model/resources.svelte.ts` is a different function and stays.

## 2. Schemas

- [x] 2.1 Move `createAreaSchema`, `createBlockSchema` and `createRouteSchema` into the shared `schema.ts` of their entity, and point their web importers at shared

## 3. Entries

- [x] 3.1 Move the create, delete and restore entries of areas, blocks and routes into the shared `queue.ts` of their entity; the block's `reopen` builds its query without `URLSearchParams`
- [x] 3.2 Add the nine entries to `sharedQueueable` and drop them from the web `queueable.ts`; the contract test is seen red once with `'areas.create'` left out of `sharedQueueable`
- [x] 3.3 Point the web tests that import a moved entry at shared; the existing test for the refused block with a pin is seen red once
  - Apply note: 3.1 to 3.3 are green only together; run the type check and tests after 3.3.

## 4. Verification

- [x] 4.1 With an uncommitted probe on a development build against a throwaway local stack, each step in airplane mode and checked in psql after the connection is back: `areas.create`; `areas.delete` of an area with blocks (`deleted_at` set); then `areas.restore` with `mode: 'soft'` (live again); on an iPad simulator. The same run on the Android phone moved to issue 2013, whose probe goes through the same queue
  - Apply note: name the area by its uuid in the delete and the restore; `deviceRefs` ignores a serial, so nothing would change on the device.
- [x] 4.2 Prettier, eslint, the web `server` and `browser` vitest projects for the touched tests, the shared and native vitest, the type checks of web, shared and native, `lint:unused`, `lint:duplication` and `lint:health` pass over the touched paths. No screen changes, so no viewport drive
