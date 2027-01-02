# Tasks

## 1. Ground

- [x] 1.1 Modify `topo/drawing/hit.ts`: give out `lineAt` (the nearest line in reach, no ghosts), with `tapped` on top of it; a test for it, seen red once; the tests of `tapped` stay as they are
- [x] 1.2 Modify `media/viewer/page/Photo.tsx`: the prop `plain`, with a story; the other `Photo` stories look as before
- [x] 1.3 Modify `media/viewer/page/ZoomView.tsx`: the props `zoom` and `hold`; its tests pass and its stories behave as before
- [x] 1.4 Modify `topo/drawing/TopoDrawing.tsx`: the prop `over`, with a story
- [x] 1.5 Modify `theme/roles.ts`: the amber of a notice and the colors of the three kinds of point; the contrast of text on the amber in `roles.test.ts`
- [x] 1.6 Create `topo/editor/useTopoEditor.ts`: the store with a Node test (`get` answers the last `set`, a subscriber hears each change, two edits in a row), and the hook
- [x] 1.7 i18n: `topos_finish` in `en.json` and `de.json`, sorted; the type check finds it

## 2. The photo's side, in `topo/editor/stage/`

- [x] 2.1 Create `touch/targets.ts`: `grabbed` and its order, with a test for each rule of design decision 3, seen red
- [x] 2.2 Create `../panel/kinds.ts`: `kindOn`, `pressKind`, a full kind; tests for the second start, the top, a redo that fills a kind, and the deselected point
- [x] 2.3 Create `touch/useStrokes.ts`: grab, move, lift and a stroke that ends early as calls of the session; the calls are tested over a real `TopoEditor`
- [x] 2.4 Create `touch/useEditGesture.ts` and `useZoom.ts`
- [x] 2.5 Create `Handles.tsx`, with a story for a selected point, a shared hold, a snap and a kind that is on
- [x] 2.6 Create `magnifier/lens.ts` (above the finger, below it near the top, inside the area at the sides; tested) and `Magnifier.tsx` with a story
- [x] 2.7 Create `ZoomReset.tsx` with a story
- [x] 2.8 Create `EditorPhoto.tsx` with stories: loading, missing, offline
  - Apply note: `PhotoGround` is sized to the fitted photo, or grey shows beside it.
  - Apply note: `plain` also takes the fade's length: 300 ms is fixed in `Photo`, and reduced motion needs 0.
  - Apply note: the photo has arrived once the 256 or the 1024 shows, and is missing only when both failed.
- [x] 2.9 Create `EditorStage.tsx` with a story that works with a finger, and drive decision 3 there on iPhone and Android before the panel is built: placing, dragging, both kinds of pinch while a kind is on, a fast drag on an enlarged photo
  - Apply note: the zoom button and the magnifier keep their size on the screen while the stage is drawn smaller.

## 3. The tools, in `topo/editor/`

- [x] 3.1 Create `panel/KindButtons` (a pair), with stories for on, off and disabled
- [x] 3.2 Create `panel/LineMenu` (a pair) with a story
- [x] 3.3 Create `panel/FieldHost` (a pair), `PanelHead.tsx` and `LinePanel.tsx`, with stories: a long name, a selected point, a conflict, an empty line
- [x] 3.4 Create `TopoEditorView.tsx`: below or beside, "Routes", the notice, read-only, the photo's move to its new size; stories for every state of the spec that work with a finger
  - Apply note: `ui/sheet/PanelBeside.tsx` needs a story of its own once a module outside its folder imports it (`src/stories.test.ts`), and so does `SheetGround.tsx` if the panel below uses it.
  - Apply note: `moved` counts from the top of the stage, so the notice's height is added to its `translateY`.

## 4. Notes

- [x] 4.1 Create `.agents/skills/ux-research/findings/2004-topo-editor.md`: what the research of the editor and of the buttons found, with links. One file per issue, as every merge caused conflicts in `findings.md`; that the skill reads the folder too is changed apart from this
- [x] 4.2 Modify `apps/native/AGENTS.md`, "Layout": what `topo/editor/` is

## 5. Verification

- [x] 5.1 First screenshots of every state on iPhone and Android for the owner, before the review of the code
- [x] 5.2 Recordings on both systems, with reduced motion too, checked against the table in the design
- [x] 5.3 The matrix of `/grnyte-verify-native`: four layouts, dark, German, smallest and largest text, TalkBack, the accessibility tree; the topo viewer and the photo viewer driven once more on both systems
- [x] 5.4 Prettier, eslint, the native vitest, the type check, `lint:unused`, `lint:duplication` and `lint:health` pass over the touched paths
