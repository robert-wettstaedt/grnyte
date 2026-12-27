# Tasks

## 1. The buttons

- [x] 1.1 Modify `apps/native/src/topo/viewer/TopoRouteRow.tsx`: a part with the buttons while the row is marked, moved by `useLayoutMotion`. Its stories show it.
- [x] 1.2 Modify `apps/native/src/topo/viewer/TopoRoutes.tsx`: a row that is marked is shown by its own layout, which now always changes with the mark, so the effect is left with the sheet's room only. The scroll waits a frame, or Android stops it at the list's old end when nothing is animated. Verify: the last row of a long list is whole after a tap.
- [x] 1.3 Modify `apps/native/src/topo/viewer/TopoViewer.tsx` and `apps/native/src/app/blocks/[id]/topos/[topoId].tsx`: "Show on map" opens the block's place, "Details" is a gap until the route page (#1333). Verify: also with another place open on the map, at full height.
- [x] 1.4 Modify `apps/native/src/forms/actions/` and `apps/native/src/auth/ui/ActionButton.tsx`: `neutral`, an outlined button for a marked row. Verify: the label's contrast on the grey row is above 4.5:1, and in dark mode Android's button stands out from the row.

## 2. Verification

- [x] 2.1 Prettier, eslint, native tests and typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 2.2 iOS: light and dark, English and German, the largest text, a recording of the mark moving.
- [x] 2.3 Android: both buttons, light and dark, German, the largest text, a recording, also with reduced motion.
- [x] 2.4 The screen reader reaches the row, then each button. TalkBack on Android, the tree on iOS.
