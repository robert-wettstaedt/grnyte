# Design

## Context

- `TopoEditor` (`apps/web/src/lib/entities/guidebook/topo/editor/editor.svelte.ts`, 660 lines) keeps, per topo, the
  lines being drawn, the lines captured at the first edit, the undo and redo stacks and the last saved signature, and
  per session the chosen topo, route, point, point kind and snap distance. Its state is Svelte's `$state` and
  `SvelteMap`. A snapshot held during a drag and the captured lines are plain fields. The rest is plain TypeScript over `@grnyte/shared/topo/path`, but for one type: `lineAccess` returns the web form's `FieldAccess`.
- It gets the device's lines through a function, `committedFor(topoId)`, which answers `undefined` while they are not
  known yet.
- It is used by the edit page, `TopoRouteCard`, `TopoEditorHud`, `keydown.ts` and `TopoEditorStage`. `writes.ts`
  imports the type `LineChange`.
- `editor.svelte.test.ts` (1,262 lines) tests it through its methods. One test also uses the web's `createConflicts`.
- The stage is the component that draws the photo with its lines and takes the gestures (`TopoEditorStage.svelte`). It computes three rules itself: `inserts` (the + signs), `sharedRings`, and `snapToleranceFor`.
- `packages/shared/src/topo/` holds `path`, `best` and `order`. Its export pattern `./topo/*` covers subfolders.
- React Compiler is on in the native app: what a component reads off an object that stays the same is kept from the
  first render.

## Options checked

1. **One class over a store that the app supplies.** Taken. The class has no fields of its own but its two inputs.
   Its methods and getters keep their names, so the web's callers and the tests do not change.
2. Pure functions `(session, args) => session`. The same rules, but each of the web's callers changes, and both apps
   would write the same wrapper around 25 functions.
3. Leave the class in the web and port it to React. Ruled out: two copies of the rules.
4. A state library (Zustand, Jotai, TanStack Store) for the store. Ruled out: the store is a getter and a setter,
   and neither app has one of these for form state.
5. `structuredClone` or Immer for the copies. Not needed: a change copies one topo's lines, as today.

No system or native library edits a line over a photo, so the rules stay the app's own code.

## Decisions

### 1. The modules in `packages/shared/src/topo/editor/`

| Module       | Holds                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `line.ts`    | the types `EditLine`, `LineValue`, `SavedLine`, `LineChange`, `PointType`; placing a point by its kind; what a line is stored as                                               |
| `snap.ts`    | `nearestWithin` (the point in reach), `toleranceOf(px, pxPerUnit, size)`: a reach on the screen as shares of the photo                                                         |
| `marks.ts`   | `insertSpots(points)`: where a + stands and after which point; `sharedHolds(lines)`: places where more than one point stands, to four decimals, as the stage counts them today |
| `session.ts` | `EditorState`, `EMPTY`, the type `EditorStore`, `PlacementIntent`, and the class `TopoEditor`                                                                                  |

- `marks.ts` answers in shares of the photo, 0 to 1. The stage multiplies by the photo's size, as it does for points.
- Point ids are `String(Math.random())`, as `convertPathToPoints` makes them: the shared package has no `crypto`.
  They live only as long as the editor is open and are never stored.
- `lineAccess` names its return type by its shape, which fits the web's `FieldAccess`; that type stays in the web.
- `topType` takes the type `TopType` of `@grnyte/shared/entities/guidebook/topo/schema`. `LineChange` stays the
  editor's own: the schema there also takes a route's uuid, which the editor never holds.

### 2. The store

```ts
export interface EditorStore {
  get(): EditorState
  set(next: EditorState): void
}
new TopoEditor(committedFor, store)
```

- `EditorState` is one readonly value and holds the snapshot of a drag too, or an editor made anew during a drag would
  lose its undo step.
- `get` answers the state of the last `set`, never one kept from a render: a handler may call two methods in a row.
- `EditorState` is never changed: a change makes a new one and leaves every part it does not touch the same
  object, so a reader of the lines sees no change when only the choice moved.
- `set` is called only when a field is another value or object. This says nothing of undo: a press on the finish that
  is already chosen stays a step, as today (see "Found, not changed"). An effect that reads the editor and calls a method that changes
  nothing must not run again.
- Lines in the state are never changed in place. A change copies the topo's lines first, so the undo stacks keep the
  earlier ones as they are and need no copies of their own.
- **Web:** `createTopoEditor(committedFor)` in `editor.svelte.ts` holds the state in `$state.raw` and returns the
  class over it. A getter reads that state, so `$derived` and effects follow it as before.
- **Native (the page's pull request):** the state is held in React, and the component makes the class anew from each
  state. That costs nothing, as the class holds nothing, and it is what the React Compiler needs. A test proves it:
  two editors over one store act as one.

### 3. What the web gives up

With one value instead of one signal per field, each reader of the editor runs again on every change of it. The
readers are a page's worth of small derivations. The lines keep their identity where they did not change, except
untouched ones: `committedFor` builds those anew on each call, on the page's own account. Moving a finger over the
photo already recomputed them, because each move changes the drawn lines.

### 4. Data

- Reads and writes: unchanged. `topos.saveLines` stays a queued mutator, sent by `saveTopoLines`.
- Schema changes: none.
- State changes a person can see: none. No look is changed, so this design has no Look section. The editor's look in
  the native app is a question to the owner on issue 2004 and is not decided by this change.

## Risks

- **An effect that loops.** Effects on the page read and write the editor. Before, a write to one field woke only
  that field's readers. `set` skips a change that changes nothing, and every such effect ends after its work is done;
  each of them is read for this, and the page is driven in the browser.
- **A test that passes on the old code path.** The tests move with the class. One web test reads the editor through a
  `$derived` and is seen red with the store held outside of Svelte's state.

## Verification

- The moved tests pass unchanged but for how they make an editor, in the `shared` project. The web's tests of the toolbar, key handler and page pass. The route card has none, so the browser run covers what it does.
- In the browser at 375x667 and 1280x800, against the local stack: draw a line with a start, two middle points and a
  top; drag a point; insert one with +; draw a second line whose start snaps to the first one's, with the ring on the shared hold; drag the line; undo and redo each; change the finish, delete a point and remove the line in the route card; switch the photo and back; save; and the
  same line shows in the viewer after a reload.

## Removed first

What the immutable state makes needless goes before the move is called done: the snapshot copies in `beginStroke`, `undo`,
`redo`, `rebase` and the capture, the two near-equal bodies of `undo` and `redo`, the `crypto` branch for ids, and the
eslint exception for the plain `Map`.

## Found, not changed

The move keeps these faults as they are.

- **Presses that change nothing cost an undo step and the redo steps** (issue 2044): a third start hold, for which the
  stage also shows a point that never lands; the finish already chosen; adding a route whose empty line is there; a
  shaky tap on a point that snaps back to its hold; a nudge or a line drag against the photo's edge.
- **A change made after a save, before its lines are back on the device, is lost** (issue 2043): the page drops the drawing
  once the device holds what was saved, without asking whether it has changed again.
- **A save can remove a line nobody removed** (issue 2045): an undo after a refused save goes back to lines without the ones
  that others added meanwhile, and a route that is deleted and restored is gone from the drawing but not from the
  captured lines. Both then count as removed.

## Lint baselines

Both fallow baselines name files by path, and CI takes a new entry for growth unless git sees a rename. The moved test's entries move with it. Those of the class and the stage are dropped, and what then shows is fixed or gets a reasoned ignore comment. The test left in the web
is `createTopoEditor.svelte.test.ts`, so that git sees the old one move.

## Size

About 14 changed files without tests, four of them new.
