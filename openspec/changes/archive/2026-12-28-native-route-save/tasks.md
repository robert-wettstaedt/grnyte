# Tasks

- [x] 1.1 Move one `wasScalar` to `packages/shared/src/forms/fields.ts` and modify its importers. Verify: it is defined
      once in the repo, typecheck passes.
- [x] 1.2 Create `packages/shared/src/entities/guidebook/route/schema.ts` from the web's `route/model/dto.ts` and modify its
      importers. Verify: the web's route server tests pass on a throwaway database.
- [x] 1.3 Create `tags.ts` (`applyTags`), `climbers.ts` (`applyClimbers`, `climberKey`) and `queue.ts` (`routeQueue`) there,
      add `routes.update` to `sharedQueueable` and drop it from the web's list. Verify: `queue.edits.server.test.ts`,
      `queue.creates.server.test.ts` and `queueable.contract.server.test.ts` pass, the last seen red with the entry in
      neither list.
- [x] 1.4 Create `was.ts` (`routeEditWas`) there with its tests from `editSeed.test.ts`, plus one that swaps one climber for
      another. Verify: that one seen red with `wasOf` over the lists.
- [x] 1.5 Check that the tests hold a tag and a climber added by someone else. Verify: seen red with the lists written
      whole, on the device and on the server.
- [x] 1.6 Verify in the web app: a route edited online and offline, tags and climbers included, at 375x667 and 1280x800.
- [x] 1.7 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
