# Tasks

- [x] 1.1 Create `packages/shared/src/forms/conflicts.ts` with a test for each rule, seen red.
- [x] 1.2 Modify the web's `seed/conflicts.svelte.ts` and the importers of `parseConflicts` to use it. Verify: the web's tests
      for conflicts, the route form and the topo editor pass unchanged, and neither rule is defined in `apps/web` any more.
- [x] 1.3 Modify `saveQueued.ts` in the native app: a refused save answers its conflicts. Its test first, seen red.
- [x] 1.4 Verify in the web app at 375x667 and 1280x800: an area's name changed elsewhere while its form is open shows Mine and
      Theirs, and a save with each does what it says.
- [x] 1.5 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
