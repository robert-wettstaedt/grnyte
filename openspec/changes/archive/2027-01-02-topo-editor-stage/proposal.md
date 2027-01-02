# The drawing stage of the native topo editor

## Why

Issue 2004 brings the topo editor to the native app. Its rules are shared already (`packages/shared/src/topo/editor/`).
This is the second of its three pull requests: the part a person draws on, as a reusable component in Storybook. The
third one puts it on a page that loads and saves.

## What Changes

- A new component `TopoEditorView` in `apps/native/src/topo/editor/`: the photo with its lines and points, the tool
  panel of the selected line or the "Routes" button in its place, and the button that resets the zoom.
- Gestures on the photo: place, drag, insert and select, with a magnifier, beside pinch, pan and double tap.
- A hook `useTopoEditor` that holds the shared session's state in React.
- The states the page will need: loading, photo not loaded, a line in the old format, a save refused, a line that
  someone else changed.
- The photo viewer's `ZoomView` lets a caller read and set the zoom and take a finger before it pans. The viewer itself
  looks and behaves as before.

Nobody can open the component outside of Storybook yet. No URL, remote function, mutator, table, synced stream or
`manifest.id` changes, and the PWA does not change.

## Non-goals

- The page: route, top bar (close, undo, redo, show lines, save), reading, saving, leaving, refused saves. It is the
  third pull request of issue 2004, and the entries `edit-line` and `draw-route` stay in `ui/gaps.ts` until then.
- The list behind "Routes", picking a route that has no line yet, switching between a block's photos: also the page.
- Adding, replacing, reordering or deleting photos: issue 2010.
- "Delete route everywhere" in the menu: it joins once the app can delete routes.
- The geometry both apps draw a line with: issue 1520.
- Faults of the shared session: issues 2043, 2044, 2072.

## Capabilities

### New Capabilities

- `topo/native-editor`: what the app's topo editor shows and how it answers a finger. The rules of the lines themselves
  are `topo/line-editing`.

### Modified Capabilities

None.

## Impact

- New: `apps/native/src/topo/editor/`
- Changed: `topo/drawing/TopoDrawing.tsx` and `hit.ts`, `media/viewer/page/ZoomView.tsx` and `Photo.tsx`,
  `src/theme/roles.ts` (the colors of the points and the amber of a notice), both message files
