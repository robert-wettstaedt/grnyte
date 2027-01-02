# Tasks

## 1. Helper and schemas

- [x] 1.1 Move `listedFirst` to `packages/shared/src/entities/guidebook/topo/order.ts`, delete the web `topo/lines/order.ts`, and point `topo/write/edit.server.ts` and the web `topo/write/queue.ts` at shared
  - Apply note: re-key or drop the entry `topo/lines/order.ts:high impact` in `.fallow-health-baseline.json`; keep the move a git rename.
  - Apply note: 1.1 and 1.2 are each green alone: run the web type check and the topo server tests after 1.2.
- [x] 1.2 Move `reorderToposSchema`, `saveTopoLinesSchema` and `topoLineSchema` to the shared `topo/schema.ts`, which exports the type `TopType`; the web `TopoLine['topType']` takes it; point the web importers at shared

## 2. Entries and lists

- [x] 2.1 Move the three entries to the shared `topo/queue.ts` and delete the web `topo/write/queue.ts`; a new line's id is `uuid()` inline in the insert's `values (...)`
- [x] 2.2 Add the three entries to `sharedQueueable`, delete the web `queueable.ts`, and point its importers at `sharedQueueable`; `write.test.ts` mocks the shared module and keeps its other exports
- [x] 2.3 The contract test compares with `nativeQueueable` alone and is seen red once with `'topos.saveLines'` left out of `sharedQueueable`
- [x] 2.4 Point the web tests that import a topo entry at shared; `queue.edits` is seen red once with the line insert of `topos.saveLines` broken
  - Apply note: 2.1 to 2.4 are green only together; run the type checks and tests after 2.4.
- [x] 2.5 `CONTEXT.md`, `apps/web/.claude/rules/write-queue.md`, the comment at `apps/web/src/lib/sync/zero/mutators.ts:19` and `.agents/skills/scaffold-entity/SKILL.md` name the one list

## 3. Verification

- [x] 3.1 With an uncommitted probe on a development build against a throwaway local stack, each step in airplane mode and checked in psql after the connection is back: `topos.saveLines` of a new line, `topos.reorder` of two topos, `topos.delete` of one; iPhone simulator
  - Apply note: the topos must be the signed-in person's own for the delete; `was` of the reorder is `orderFingerprint` of the topo ids in the stored order, built in the probe as `apps/web/src/lib/components/forms/seed/fingerprint.ts` does.
  - Apply note: after step 1 and before the connection is back, also read `pending` of the topo's row on the device.
  - Apply note: run on an iPad simulator, the one that was free; the app was cut off from the stack instead of airplane mode, which a simulator does not have. Each step showed on the device at once (the line under a device id with the topo marked, the new order, the topo gone with its line) and stood in the database after the connection was back.
- [x] 3.2 Prettier, eslint, the web `server` and `browser` vitest projects for the touched tests, the shared and native vitest, the type checks of web, shared and native, `lint:unused`, `lint:duplication` and `lint:health` pass over the touched paths. No screen changes, so no viewport drive
