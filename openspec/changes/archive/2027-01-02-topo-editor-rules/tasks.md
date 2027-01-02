# Tasks

## 1. The rules in the shared package

- [x] 1.1 Create `packages/shared/src/topo/editor/line.ts` and `snap.ts` from the types and plain functions of the web's `editor.svelte.ts`, each with a test: the order by kind and the caps, a repeated point at a save, the reach on both axes. Each test is seen red once with its rule broken
- [x] 1.2 Create `session.ts` with `EditorState`, `EditorStore` and `TopoEditor`, every getter and method under its present name; move `editor.svelte.test.ts` to `session.test.ts`, changed only in how it makes an editor and in holding its one path fixture itself; the test with `createConflicts` goes to the web test of 2.2. They pass in the `shared` project
- [x] 1.3 `session.test.ts` also holds: two editors over one store act as one, across a drag too; choosing what is chosen and ending a drag that did not start do not call `set`; an undo after a drag gives the lines object from before it. Each is seen red once
- [x] 1.4 Create `marks.ts` (`insertSpots`, `sharedHolds`) with a test, from the stage's `inserts` and `sharedRings`; seen red once with the start-hold rule dropped

## 2. The web on the shared rules

- [x] 2.1 `editor.svelte.ts` keeps only `createTopoEditor`, over `$state.raw`; the page, card, toolbar, key handler, `writes.ts` and their tests import the types from shared and make an editor with it. The type check and the tests in `topos/edit/` pass
- [x] 2.2 A new web test `createTopoEditor.svelte.test.ts` reads the editor through a `$derived` and an effect, and is seen red with the state held outside of `$state.raw`; it also takes over the test with `createConflicts`
- [x] 2.3 `TopoEditorStage.svelte` takes `insertSpots`, `sharedHolds` and `toleranceOf` from shared. No test renders the stage, so the second line in 4.1 is its check: the ring sits on the shared hold, and a start within reach snaps
- [x] 2.4 Move the moved test's entries, and drop those of the moved code and what the stage no longer needs, in `.fallow-health-baseline.json` and `.fallow-dupes-baseline.json`; `lint:health` and `lint:duplication` pass with no other new entry

## 3. Hand-over

- [x] 3.1 Issue 2004 says what the stage and the page need to know, and issue 1984 that its fix belongs in the shared session; the note says that the page, not the session, decides when to lay the changes on the device's lines after a refusal

## 4. Verification

- [x] 4.1 Drive the PWA's editor at 375x667 and 1280x800 as design "Verification" lists
- [x] 4.2 Prettier, eslint, the shared vitest, the web `browser` and `server` projects for the touched tests, the type checks of web, shared and native, `lint:unused`, `lint:duplication` and `lint:health` pass over the touched paths
