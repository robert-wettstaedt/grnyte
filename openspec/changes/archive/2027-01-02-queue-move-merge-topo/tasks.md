# Tasks

## 1. Pure helpers

- [x] 1.1 Create `packages/shared/src/entities/guidebook/block/order.ts` with `destinationOrder` and `reorderedSlots` and move their test cases beside it; the web `order.ts` and `order.test.ts` keep the rest, and the web importers point at shared
  - Apply note: the web `order.ts` names the shared file in one line.
- [x] 1.2 Move `merge/model/fields.ts` whole to `packages/shared/src/entities/device/mergeFields.ts` with its `stepAfterPick` and `merge fields` test cases; the `mergeArgs` cases stay in the web as `sides.test.ts`; point the web importers at shared
  - Apply note: re-key the entry `merge/model/fields.ts:high impact` in `.fallow-health-baseline.json` to the new path, or drop it if fallow no longer reports the file; keep the move a git rename.

## 2. Schemas

- [x] 2.1 Move the move and merge schemas of areas, blocks and routes, `reorderBlocksSchema`, `blockGeolocationSchema` and `setBlockGeolocationSchema` into the shared `schema.ts` of their entity, and point their web importers at shared
  - Apply note: `routes/(app)/blocks/[id]/edit/page.svelte.test.ts` imports `setBlockGeolocationSchema` too.

## 3. Device writes and entries

- [x] 3.1 Move `deviceMoves.ts` and `deviceMerges.ts` to `packages/shared/src/entities/device/`, typed with `@powersync/common`; point `merge/move/moves.ts` and its test's mock at shared
- [x] 3.2 Move the eight entries into the shared `queue.ts` of their entity and delete the three web `write/queue.ts` files
- [x] 3.3 Add the eight entries to `sharedQueueable` and drop them from the web `queueable.ts` (and correct what `CONTEXT.md` says the web list adds); the contract test is seen red once with `'areas.move'` left out of `sharedQueueable`
- [x] 3.4 Point the web tests that import a moved entry or `moveNames` at shared; a moved test case in shared is seen red once with `reorderedSlots` broken
  - Apply note: 3.1 to 3.4 are green only together; run the type checks and tests after 3.4.

## 4. Verification

- [x] 4.1 With an uncommitted probe on a development build against a throwaway local stack, each step in airplane mode and checked in psql after the connection is back: `blocks.move` into another sector with args from `moveNames`; `blocks.merge` of two blocks in one sector, named by uuid; iPhone simulator
  - Apply note: the server refuses a merge whose `values` leave a field open that both blocks hold with different values (`refuseNewConflicts`): send the survivor's name, `description` if both have one, and `geolocationFrom: 'survivor'` if both have a location; `was: {}`. The source needs a route.
- [x] 4.2 Prettier, eslint, the web `server` and `browser` vitest projects for the touched tests, the shared and native vitest, the type checks of web, shared and native, `lint:unused`, `lint:duplication` and `lint:health` pass over the touched paths. No screen changes, so no viewport drive
