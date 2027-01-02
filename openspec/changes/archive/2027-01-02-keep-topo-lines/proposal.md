# Keep the topo lines nobody removed

## Why

A save in the topo editor sends each route whose line differs between the lines captured at the first edit and the
drawing now. A line that is captured but missing from the drawing counts as removed, and the server deletes it. In
two cases the line is missing although nobody removed it, so the save deletes someone's work (issue 2045):

1. A save is refused, and so is the next one, or it has not reached the device yet. The person presses Undo. The step
   that comes back was made before the refusal and lacks a line that someone else added meanwhile.
2. A route is deleted in the editor and restored with the snackbar's Undo. The editor took the line out of the
   drawing but not out of the captured lines.

Both are reproduced by tests in `session.test.ts` that fail on the code as it is.

## What Changes

- After a refused save, the undo and redo steps are laid on the device's lines too, not only the drawing.
- A deleted route's line leaves the captured lines too, so no save names it. It is kept aside, and the snackbar's Undo
  puts it back as it was drawn, unsaved changes included.
- The exception for issue 2045 leaves the spec `topo/line-editing`.

No text, look, URL, remote function, mutator or `manifest.id` changes. An open tab keeps the old behaviour until it is reloaded.

## Non-goals

- A change made right after a save that is lost (issue 2043), and presses that change nothing but use up a step (issue 2044).
- Refused lines opened while the device still shows them (issue 1984).
- A deleted route that comes back by another way than the snackbar while the editor is open, such as another person
  restoring it, and a line on a photo whose present changes all began between the deletion and the Undo.
  The line then shows when the changes are discarded or the editor is opened again, as any line that arrives
  meanwhile. No save removes it.
- The unsaved changes of a deleted route's line, once the photo's other changes were saved or discarded before the
  Undo. The stored line comes back.
- The native editor's screens (issue 2004). It uses the same session, so it gets both fixes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `topo/line-editing`: what undo gives back after a refused save and after a route was deleted and restored, and the
  save's exception that goes.

## Impact

- `packages/shared/src/topo/editor/session.ts` and its test
- `apps/web/src/routes/(app)/blocks/[id]/topos/edit/+page.svelte` (the snackbar's Undo) and `page.svelte.test.ts`
- No table, route, mutator or synced stream
