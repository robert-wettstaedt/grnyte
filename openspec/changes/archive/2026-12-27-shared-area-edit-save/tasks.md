# Tasks

- [x] 1.1 Create `packages/shared/src/entities/feed/event/changed.ts` and `packages/shared/src/forms/was.ts` (`wasOf`) from the
      web's code, with a test for `wasOf` seen red, and modify their web importers. Verify: neither is defined in `apps/web` any more, typecheck passes.
- [x] 1.2 Create `packages/shared/src/entities/guidebook/area/schema.ts` from the web's `area/model/dto.ts` and modify its
      importers. Verify: the web's area server tests pass.
- [x] 1.3 Create `packages/shared/src/entities/guidebook/area/queue.ts` from the web's `areaQueue`, add it to
      `sharedQueueable` and drop it from the web's list. Verify: `queue.edits.server.test.ts` passes, and `queueable.contract.server.test.ts` too, seen red with the entry in neither list; a grep shows it in the shared one only.
- [x] 1.4 Verify in the web app: an area edited online and offline, at 375x667 and 1280x800.
- [x] 1.5 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
