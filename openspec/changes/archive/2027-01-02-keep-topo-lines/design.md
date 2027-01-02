# Design

## Context

- `TopoEditor` (`packages/shared/src/topo/editor/session.ts`) keeps per topo: `captured` (the lines at the first edit
  or the last save), `docs` (the drawing), `past` and `future` (the steps, each a whole set of lines), `saved` (the
  signature last saved), and `pending` (the lines before a gesture). Its state is one readonly value in a store.
- `touchedFor` compares `captured` with the drawing. `changesFor` makes the save from it.
- `rebase` runs before the save that follows a refusal. It lays the touched routes on the device's lines, captures
  those, and pushes the earlier drawing as a step. The older undo steps stay as they were, the redo steps are lost.
- `removeRouteEverywhere` filters the route out of `docs`, `past`, `future` and `pending`, not out of `captured`. The
  edit page calls it once a route's delete succeeded, and offers Undo with `restoreRoute`.
- The edit page is the only caller of both. The native app has no editor yet.

## Decisions

### 1. `rebase` lays every step on the device's lines

One private function lays a set of lines on the device's: the routes that differ from `captured` take their line from
the set or lose it, all others are the device's. `rebase` uses it for the drawing, each step in `past` and `future`,
and `pending`.

- It pushes no step of its own any more: the earlier drawing, laid on the device's lines, is the drawing itself.
- So Undo after a refusal takes back the person's own last change. A line the person redrew and someone else
  redrew too becomes the other person's, not the one before both.
- Redo steps are kept too. Today that push clears them.
- A line that is added but has no point yet is not "touched". It is kept where the device has no line for its route, so an
  undo to the moment after adding a route still has a line to draw on.
- `saved` is dropped for the topo: the device's lines are what the drawing is compared with from then on.

Alternative: end the steps at a refusal. Smaller, but the person loses their undo for a fault that is not theirs.

### 2. A deleted route's line is kept aside and put back

`removeRouteEverywhere` takes the route's line out of `captured` as well. For each topo with a
drawing it keeps the captured and the drawn line in a new field of `EditorState`, `removed`, by topo. The new
`restoreRouteEverywhere(routeFk)` puts the captured line back into `captured`, and the drawn one into the drawing, every
step in `past` and `future`, and `pending`.

- Each step gets the same line, so no undo or redo, before or after the restore, can lose it or take it back. The
  steps that changed this line alone change nothing any more, as today. Discard still gives the stored line.
- A photo on which the route has a line again keeps that one: the route can come back another way before the Undo.
- The captured line comes back as it was, also when someone else redrew it meanwhile. As with every line that others redraw
  while a drawing is open, the drawing shows the earlier one, and a save that changes it is refused and shows the
  conflict. The device cannot be asked at that moment: online, the restored route reaches it only after the answer.
- A line the person had removed before they deleted the route stays removed after the restore.
- `forget` and `discardAll` drop what was kept for the topo: its drawing is over, and the restored route shows the
  device's line. That includes a save of the other lines that has reached the device, so the deleted route's own unsaved
  changes are lost then. Kept longer, they would come back into a later drawing that began without them.
- `saved` becomes the set of the saved topos, and `captured` is what the drawing and the device are compared with. A kept
  signature with the deleted line would never match the device again. With decision 1 that signature is always the one of
  `captured`; before it, a rebase moved `captured` alone.
- Where the restored line has unsaved changes, the topo leaves `saved`. Otherwise the drawing would be
  dropped with them once the device has caught up with the earlier save.
- A topo without a drawing when the route is deleted, or whose drawing ended before the restore, has nothing kept: the device's lines show there, before and after.
  If a new drawing begins before the restore, neither the captured lines nor the drawing have the
  line, so no save removes it, and it shows again when the changes are discarded or the editor is opened again. That is how every line that arrives meanwhile behaves.

Alternative: keep the line everywhere and hide it while the route is deleted. Ruled out: an undo or redo while it is
hidden still moves the drawing to a step without the line, and after the restore the next save removes it.

### 3. The page

The snackbar's `onUndo` calls `restoreRoute` and, once that succeeded, `editor.restoreRouteEverywhere(id)`. If the
restore fails, the line stays away. The writes stay as they are: `topos.saveLines`, `routes.delete` and `routes.restore`
are mutators, and the lines are read from a synced stream.

## Tests

`session.test.ts`, seen red first:

- Undo and redo after a refusal keep a line drawn meanwhile. An undone redraw gives the other person's line. An added
  line without points survives a refusal.
- A deleted route is in no save, and comes back with its unsaved changes. Undo and redo after the restore never lose it.
  The same with an undo, a redo, a save or a refusal between the delete and the restore.
- A topo that was saved before the delete still counts as synced. A restored line with unsaved changes stays when the
  device catches up with an earlier save.

`page.svelte.test.ts`: on a photo with a change, the snackbar's Undo (the `onUndo` handed to the mocked `offerUndo`) brings the line
back, and the next save does not name it.

## Verification

Nothing looks different, so there are no screenshots. The PWA is driven at both sizes, each step starting with a change
on the photo, without which the faults do not show:

1. Move a point of line 1, delete the route of line 2, press Undo in the snackbar, save, reload: both lines are there.
2. Move a point of line 1 while a second session redraws line 1 and adds line 3. Save: refused. Once line 3 is on the
   first device, its sync stream is held, and the second session redraws line 1 once more. Save: laid on the device's lines and refused again, so the drawing and its steps stay. Press Undo,
   change line 2, save, reload: line 3 is there.

The native app has no screen that runs this code, so no device is needed.
