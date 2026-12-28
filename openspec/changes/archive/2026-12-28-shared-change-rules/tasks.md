# Tasks

- [x] 1.1 Move `change.test.ts` to `packages/shared/src/entities/feed/event/change/`, with the library's own types. Seen red
      there before the rules exist.
- [x] 1.2 Move `change.ts` beside it, with `ChangeTopo` and `ChangeEntity`, and `diff` to the library's dependencies. Verify:
      the library's tests and `npm run check` pass.
- [x] 1.3 The web's `card.ts`, `EventChanges.svelte`, `ProseDiff.svelte`, `line.fixture.ts` and `verbs.test.ts` import the
      library. Verify: the feed tests pass with unchanged expectations and snapshots.
- [x] 1.4 `CONTEXT.md`, the comments that call the rules the web's, and the lint baseline name the new place.
- [x] 1.5 Over the touched paths: prettier, eslint, vitest, the typecheck of the library, the web and the app,
      `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 1.6 The open list of changes looks as before in Storybook at 375x667 and 1280x800.
- [x] 1.7 The rules run in the app's engine: a bundle of them builds for the app and compiles with its Hermes compiler.
- [x] 1.8 The review loop ends on a clean round.
