# Tasks

- [x] 1.1 Move `stringToNumberOptional`, `boundedDegrees`, `optionalCoordinate` and one `wasText` to
      `packages/shared/src/forms/fields.ts` and modify their importers. Verify: none is defined in `apps/web` or in the area's
      schema any more, typecheck passes.
- [x] 1.2 Create `packages/shared/src/entities/guidebook/block/schema.ts` from the web's `block/model/dto.ts` and modify its
      importers. Verify: the web's block server tests pass on a throwaway database.
- [x] 1.3 Create `packages/shared/src/entities/guidebook/block/pin.ts` (`writePin`) and `queue.ts` (`blockQueue`), add
      `blocks.update` to `sharedQueueable` and drop it from the web's list. Verify: `queue.edits.server.test.ts` and
      `queueable.contract.server.test.ts` pass, the second seen red with the entry in neither list.
- [x] 1.4 Check that `queue.edits.server.test.ts` holds the pin when `was` does not name it. Verify: seen red with the `pin`
      check removed from `blockQueue`.
- [x] 1.5 Verify in the web app: a block edited online and offline, its pin kept, at 375x667 and 1280x800.
- [x] 1.6 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
