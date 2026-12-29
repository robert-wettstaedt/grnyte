# Tasks

Left out again before the merge: 1.1, 1.2, 1.4, 1.5 and 2.1 (see "Outcome" in the design). 3.1 describes the check with them.

## 1. Fix the causes

- [x] 1.1 Create `patches/react-native+0.88.2.patch`: `Text.js` keys its native view by the density on Android, which one provider at the app's root holds.
- [x] 1.2 Create `patches/react-native-svg+15.16.0.patch`: `Svg.tsx` does the same.
- [x] 1.3 Measure what the listeners cost, against `develop`, with development mode off: how long a page with many texts and icons takes to mount. The limit and
      the way out are in the design.
- [x] 1.4 Modify `patches/react-native-screens+4.31.0.patch`: `ScreenStackHeaderConfig` makes its bar anew at a new density, `ScreenDummyLayoutHelper` its views.
  - Apply note: the new bar takes over what hides the old one from TalkBack and the keyboard under a sheet. Checked in 3.1 with the layers sheet open.
- [x] 1.5 Modify the same patch: `Screen` passes a density change on that it missed while detached.
- [x] 1.6 Modify `GradeChip.android.tsx`, `DrawRow.tsx` and `PushSetup.tsx`: a key for the dashed border.
- [x] 1.7 Modify `images.ts`, the three still maps that draw a marker and `useMarkerImages.ts`, which keeps those of the big map: a new density draws them anew.

## 2. Take the workarounds out

- [x] 2.1 Modify `StillMap.tsx`, `BaseMap.tsx` (the credit only) and `(tabs)/_layout.android.tsx`: no key for texts and drawings. A still map's picture carries the density in its name.

## 3. Check it

- [x] 3.1 On the phone, from 440 to 320 dpi and back, against a fresh start: feed, profile, a route's page, a new ascent with input, a page below the open one, a tab in
      the background, a page opened after the change, another line marked in the topo viewer before and after the change, a block's location page under its layers sheet, a conflict's still map with a sharp marker, the map's credit, a text field, the push card
      on the debug page and the story `Undrawn` of `RouteBody` for `DrawRow`. The app stays the same process, and TalkBack still names the header's buttons (`/grnyte-verify-native`). The same change stands in for a foldable's second screen, which
      sends the app the same event.
  - Result: all of it looks as after a fresh start. TalkBack itself was not run: the names of the header's buttons were read from the accessibility tree. No text
    field was open during the change with the final build.
- [x] 3.2 On an iPhone simulator: texts, drawings and a header look as on `develop`.
- [x] 3.3 Modify `apps/native/AGENTS.md`: what the patches do, and that a new dashed border needs a key.
- [x] 3.4 Create the follow-up issue with `npm run issues:followup` that takes the text patch out with React Native 0.89.
- [x] 3.5 Prettier, eslint, native tests and typecheck, `lint:unused`, `lint:duplication`, `lint:health`.

## Discovered
