# Tasks

- [x] 1.1 Create `packages/shared/src/queue/queued.server.test.ts`, seen red: an edit names its row by number, a create by its
      uuid, a move its rows and their new parent, and a row that no queued write names is not among them.
- [x] 1.2 Modify `queue.ts` (`queuedSubjects`) and `keys.ts` (`namesRow`) in `packages/shared/src/queue/`.
- [x] 1.3 Modify the web's `db.svelte.ts` to use both. Verify: its tests pass unchanged.
- [x] 1.4 Modify the native `serverCopy.ts` to use both. Verify: its test and the area form's tests pass unchanged.
- [x] 1.5 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 1.6 The review loop ends on a clean round.
