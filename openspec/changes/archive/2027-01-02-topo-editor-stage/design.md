# Design

## Context

- The shared session `TopoEditor` (`packages/shared/src/topo/editor/session.ts`) holds the rules of the lines over one
  immutable `EditorState` in an `EditorStore` (`get`, `set`). One edit calls `set` several times. `marks.ts`
  answers where a + stands and which holds are shared, `snap.ts` turns a reach on the screen into the session's units.
- The PWA's reference is `TopoEditorStage.svelte`, `TopoLens.svelte` (the magnifier) and `TopoRouteCard.svelte`.
- The native viewer has `TopoDrawing` (photo plus svg lines, one of them marked, dashed "ghosts"), `hit.ts` (which line a tap
  means), `stageOf` and `drawingOf` (`draw.ts`), `Photo` and `ZoomView` (pinch, pan, double tap, tap). `ZoomView` keeps its scale and offset to itself.
- `usePhotoLoad` and `PhotoGround` (`topo/picture/`) say whether a photo is there and pulse until it is.
- React Compiler is on: what is read off an object that stays the same is kept from the first render.

## Look

Decided by the owner on 2027-01-02; the full text is the comment "Look decided" on issue 2004. In a sentence: the photo fills the page,
and the selected line's tools stand in a small panel below it, or beside it in a low, wide window. Effort medium, deviation some:
the three kind buttons switch on and off as in the PWA, in place of one segmented control. Ruled out by the owner: a fourth choice "Move"
or "Edit", and taps that add points without a mode.

Settled here, within that look:

- **Ground around the photo:** black in both appearances, as in the app's own topo viewer. The PWA's editor is a dark grey.
- **Double tap:** at fit it enlarges, enlarged it goes back to fit. The viewer steps to 2x, then 4x, then back; here the decision says it resets.
- **Where the panel stands:** below, at most 480 wide and centered. Beside where `layoutOf` (`ui/sheet/layout.ts`) answers `card`: a window of
  compact height with enough width left. A tablet has it below.
- **Kind buttons:** Expo UI has a real one on each system. iOS: SwiftUI's `Toggle` with `toggleStyle('button')`, which Apple names for
  use outside of lists. Android: Compose's `ToggleButton`, which changes its corners as well as its color. Material's connected
  button group is not in Expo UI 58.2, and its older segmented button is no longer recommended.
- **Finish:** the app's `ChoiceField` (the system's segmented control), so that a choice that is always set looks different from buttons that switch on and off.
- **Kind buttons:** above 1.25 times the text size (the steps 1.3 on Android and 1.35 on iOS) they stand below each other: beside the photo a name with its count no longer fits one of three.
- **Name and icons:** one line, cut off at its end. Above 1.5 times the text size (`LARGE_TEXT`) the name gets a line of its own with the icons below, and the panel takes at most half of the window's height and scrolls.

### Guidelines for the buttons

| Page                                                                                    | What it says                                                                                                                      | Here                                                                                                      |
| --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| [Apple, Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles) | Outside of a list use a button that behaves like a toggle; make the state obvious, not by color alone; prefers an icon to a label | fill and text color change, and the + signs on the photo go. A label, because no symbol says "start hold" |
| [Material, Button groups](https://m3.material.io/components/button-groups/guidelines)   | Connected groups of toggle buttons for single or multiple selection; a selected one changes its shape; one line, no wrapping      | the same buttons, not connected: Expo UI lacks the group. They stand below each other in large text       |
| [NN/g, Modes](https://www.nngroup.com/articles/modes/)                                  | Show the mode in at least two ways                                                                                                | the lit button, and the + signs that go                                                                   |

## Options checked before building by hand

- **Editing a shape over a photo:** neither SwiftUI, Compose, Expo UI nor an installed library has it. PencilKit and ink
  libraries draw freehand strokes, not points.
- **Magnifier:** UIKit's loupe (`UITextLoupeSession`) works on text only, Android's `Magnifier` widget has no Expo or React Native wrapper, and own native code needs the owner. Drawn by hand from the photo that is loaded already.
- **Skia in place of svg:** the viewer draws with svg. A second renderer would be a third copy of the geometry (issue 1520).
- **Gestures:** `react-native-gesture-handler` 3.5 has `useManualGesture`, which decides on touch down whether it takes a finger.

## Decisions

### 1. State in React

`useTopoEditor(committedFor)` in `topo/editor/useTopoEditor.ts` keeps an `EditorStore` for the life of the component, reads it with
`useSyncExternalStore` and answers a new `TopoEditor` over it on each render. It opts out of the React Compiler
(`'use no memo'`): a kept editor would show old values. `get` answers the last `set` at once. `editorStore()` is a plain function with a Node test.

### 2. A zoom that its caller can read and set

`ZoomView` takes three optional props. Without them it does what it does today.

- `zoom`: the shared values `scale`, `x`, `y`, made by the caller. The editor makes them in `topo/editor/stage/useZoom.ts`, whose `toFit()` also
  tells the caller's `zoomed` state, or the pan would stay on.
- `smallest`: how far a pinch goes out.
- `hold`: `{ gesture, held, placing }`. `gesture` runs beside pinch and pan, and takes the touch from the taps once it is active. While the shared value `held` is true, a
  pan moves nothing, and throws nothing when it is let go. `placing` switches the double tap off. With `hold`, a double tap on an enlarged photo goes back to fit.

### 3. Which finger draws

`useEditGesture` is a manual gesture, decided on the UI thread, since the pan would otherwise start first.

- **Down, first finger:** `grabbed(targets, point, scale, placing)` answers `place`, a point, a +, the selected line, or nothing. Nothing: the gesture
  takes no finger until all are up, and pan, tap and double tap go on as in the viewer. It fails only then: a failed handler on Android forgets the fingers that are still down. Otherwise it stops a photo that still glides, sets `held`, and becomes active: at once for `place`, a point and a +, and for the line
  only once the finger has moved 4 dp. So a double tap on the line still zooms, and a single one changes nothing.
- **Order:** while a kind is on, always `place`. Else a + or a point, whichever is nearer within 22 dp; a + wins a tie, as it lies on top. Then the line within 12 dp. These
  are distances on the screen: `scale` is the zoom times how much smaller the whole stage is drawn (decision 5).
- **A second finger at any time:** the gesture ends without placing and frees `held`. A drag that has moved a point keeps what it moved as one undo step. It takes no finger again until all are up.
- **Move:** under 4 dp from the start nothing happens, except for `place`, which shows its preview at once.
- **Up:** `place` places; an unmoved finger selects its point or inserts at its +; a moved one on a + does nothing.
- **Another line** is a tap of `ZoomView` and not a grab, so a pan may begin on it. The dashed lines of a conflict take no tap.

`targets` is a shared value written after each render: points and + signs in dp from the photo's middle at fit, and the selected line as the points of `sampled(d)`.
`grabbed` and its helpers stand in `touch/targets.ts` as `const` worklets in the order of their use, as in `zoom.ts`, with a Node test.

On the JS thread `useStrokes` turns grab, move and lift into calls of the session and sets `snapTolerance` at each grab, for 24 dp as the PWA does for touch. Moves are merged to one per frame: each redraws the lines.

**Who switches a kind off.** The session leaves `pointType` set when a kind is full, and a third start would still cost an undo step. So `panel/kinds.ts` owns it,
with a Node test: `kindOn(editor)` answers nothing for a kind that is full (also after a redo), and the stage and the buttons read only that; after a placed point that fills the
kind, `useStrokes` clears `pointType`; `pressKind` switches a kind on or off and deselects the point, as the PWA does.

### 4. Drawing

`TopoDrawing` gets one prop, `over`: svg drawn above the lines. `topo/editor/stage/Handles.tsx` draws there, in this order: rings on shared holds, the ring of
a snap, the point about to be placed, the points with the ring of the selected one, and the + signs. Colors by kind as in the PWA: start in the tint, top in green, middle white. They join `src/theme/roles.ts`, the first
set there for a photo, and so does the amber of a notice.
Lines are numbered from left to right by the caller. Ghosts are `LineInput` with `ghost` and a negative id.

`hit.ts` gives out its search for the nearest line as `lineAt`, which leaves out ghosts; `tapped` uses it.

### 5. The photo makes room

As `SheetOver` does, the stage is laid out once, for the whole room, and moved and scaled when the tools below it change their height: a new layout would jump, since photo and svg have sizes of their own.
`moved` (`ui/sheet/heights.ts`) gives the numbers, and `ZoomView` takes `frame` and `shrunk` as above the sheet. An enlarged photo keeps its zoom and is pulled in to the new edges, which `ZoomView` does already.
The tools report their height by `onLayout`. Beside, their column stays with "Routes" in it, so the photo does not move.

`Photo` gets a prop `plain`: no spinner and no icon of its own. The editor lays it over `PhotoGround` and says in words when it is missing. The stage takes touches only once the photo has arrived.

### 6. The parts

All in `topo/editor/`, all new.

| Module                                                                                                                     | What it is                                                                |
| -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `useTopoEditor.ts`                                                                                                         | decision 1                                                                |
| `EditorTools.tsx`                                                                                                          | the panel, "Routes", or why neither                                       |
| `ToolsBelow.tsx`                                                                                                           | the place under the photo, and how one of the tools gives way to the next |
| `TopoEditorView.tsx`                                                                                                       | the whole: stage and tools, and where they stand                          |
| `stage/EditorStage.tsx`, `EditorPhoto.tsx`, `EditorNotice.tsx`, `Handles.tsx`, `zoom/ZoomReset.tsx`, `zoom/useZoom.ts`     | the photo's side                                                          |
| `stage/magnifier/Magnifier.tsx`, `lens.ts`                                                                                 | the magnifier and where it stands                                         |
| `stage/touch/targets.ts`, `useEditGesture.ts`, `strokes.ts`, `useStrokes.ts`                                               | decision 3                                                                |
| `panel/LinePanel.tsx`, `PanelHead.tsx`, `kinds.ts`, `lineActions.ts`, `KindButtons`, `LineMenu`, `FieldHost` (a pair each) | the tools                                                                 |

Reused: `PanelBeside` for the panel beside the photo, `moved` and `layoutOf`, `GradeTag`, `ConflictField`, `ChoiceField`, `PressableButton`, `ActionButton` (for "Routes"), `PhotoGround`, `useLayoutMotion`.
Looked at and not used:

- `DetailsSheet`: its sheet is dragged and has four heights. The panel here is as high as its content.
- `MoreMenu`: its entries are the fixed set of a place's page, and its button is a tile. `LineMenu` takes over its Compose menu's parts.
- `TileButton`: a tile with an icon above its label. `KindButtons` takes over how it sets Compose's `ToggleButton`.
- `FieldHost` is there because on iOS `ChoiceField` is a row without a `Host`, and on Android it brings one.

`TopoEditorView` takes the editor, the topo, the lines with grade and number, the selected route (grade, name), `conflict`, `notice`, `readOnly`, `loading`, and callbacks for "Routes" and the menu. It reads and writes no data: no synced stream, no server read, no mutator, no remote function, no schema change.
With `readOnly` no touch selects or changes a line, no panel opens, and the reason stands in the place of "Routes"; zooming works. "Show lines" of the page's bar needs no prop: the page deselects the route and passes no lines.

### Differences from the PWA

Decided by the owner: the seven points in the comment "Look decided" (one button to close, a bin with a fixed place, the menu, a button lit only while it places, two-finger zoom while placing, saving closes, no "Discard").
Following from native controls, and shown to the owner with the first screenshots: another line is selected on lifting the finger, not on touching; a full kind switches itself off; no minimize button; the ground is black.
As in the PWA, the photo can be pinched down to half its size (asked for by the owner): points at its edge are then away from the screen's edge. Only the editor passes `smallest` to `ZoomView`; the viewer still ends at fit.

### 7. Texts

One new key in both languages: `topos_finish`, the spoken name of the finish choice. The buttons show "Start 1/2", "Middle 3", "Top 1" from the kind's name and its number, and say "Start, 1 of 2" with `common_position`. The sentence of a refused save belongs to the page.
Existing: `topos_start`, `topos_middle`, `topos_top`, `topos_topFinish`, `topos_topout`, `topos_deletePoint`, `topos_removeLine`, `topos_editRoute`, `topos_routes`, `topos_resetZoom`, `topos_photoMissing`, `topos_photoOffline`, `topos_legacyReadOnly`, `common_more`, `common_close`.

## What changes on the screen, and how it moves

Springs are the app's (`useLayoutMotion`, 0.4 s, no bounce). With reduced motion all of it is at once, as `useLayoutMotion` has it everywhere in the app.

| Change                                 | How                                                                                                    |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Panel or "Routes" comes and goes       | fades in and out (150 ms); the photo takes its new size and place with the spring                      |
| Panel changes its route                | grade and name change at once: the line on the photo draws itself, and two moving things would compete |
| A line is selected                     | the viewer's: it draws from its start to its top, the others dim                                       |
| A kind button goes on or off           | the system's own (iOS fills it, Android also moves its corners)                                        |
| A count changes                        | at once: it follows the finger that placed the point                                                   |
| The bin gets or loses its color        | fades (150 ms)                                                                                         |
| A point is placed, or goes             | appears and goes at once under the finger: a delay would read as lag                                   |
| A point, line, ring or magnifier moves | follows the finger, never animated                                                                     |
| The magnifier comes and goes           | fades (80 ms out)                                                                                      |
| + signs go while a kind is on          | at once, with the button                                                                               |
| The zoom button comes and goes         | fades (150 ms); its number changes at once                                                             |
| The zoom resets                        | the spring of the double tap (0.35 s); with reduced motion at once                                     |
| The notice comes and goes              | fades, and the photo makes room with the spring                                                        |
| Mine or Theirs                         | the segmented control's own; the two lines swap at once, as solid and dashed change places             |
| The photo arrives                      | fades over the pulsing grey (300 ms, 0 with reduced motion)                                            |

## Risks

- **The gesture's races differ by system.** iOS can report two fingers as one event, Android reports one each. Both are driven, and every callback once: a helper lifted out of a worklet crashes only in the running app.
- **Redrawing svg at each move** lagged on Android: the system paints a whole svg again for one change in it, 53 ms a move on a Pixel 5 with every line on it. The editor therefore draws the selected line and the handles on an svg of their own (`apart` of `TopoDrawing`), which brought a move to 20 to 28 ms in a Release build. The viewer keeps one svg.
- **A fade that starts at mounting is over before Android has built the Material controls.** The tools fade in once they are laid out.
- **The viewer uses the changed `ZoomView`.** Its tests and stories run again, and pinch, pan, double tap and tap are driven in the topo viewer and the photo viewer.

## Verification

- Node: the store, `grabbed`, the numbers and places of the magnifier, `lineAt`, the colors' contrast. Each is seen red once.
- Storybook on iPhone and Android, every state; the four layouts; light and dark; English and German; largest and smallest text.
- Recordings of both systems, with reduced motion too: placing, dragging with a snap, a pinch with both fingers at once and with a late second finger while a kind is on, the panel coming and going.
- TalkBack heard, VoiceOver's tree read.
- The PWA is not touched, so the run at 375x667 and 1280x800 does not apply.

## Size

About 25 files without tests, stories and texts.
