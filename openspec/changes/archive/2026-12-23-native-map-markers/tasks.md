# Tasks

Paths are under `apps/native/` unless they start with `packages/` or `apps/web/`. "Decision 3" is
`add-native-app`'s design decision 3; "the spec" is `map/markers`. Zooms are the shared rules' (256 px tiles);
MapLibre's are one less.

Every task that names a test writes it first and sees it fail before the code exists. Removed first: the web's
own copy of the name rule (1.1). The app holds no marker code to remove.

## 1. Shared rule

- [x] 1.1 Move `apps/web/src/lib/map/markers/names.ts` and its test to `packages/shared/src/map/markers/`, and
      point the web's two imports at `@grnyte/shared/map/markers/names`. Verify: the moved test passes in the
      shared package, and the web's `layers` and `styles` tests still pass.

## 2. Packages

- [x] 2.1 Add `@shopify/react-native-skia` at the version `bundledNativeModules.json` names, with the peers it
      asks for. Verify: `npm ls react react-native` lists one version of each, and `npx expo export` finishes for
      both platforms.
- [x] 2.2 Glyph files for one open font, built by a script from the font file and kept under `assets/`, with
      the font file itself for measuring name widths. Find how MapLibre reads them from the app (an `asset://`
      address, or files copied once to the documents folder) on both platforms. Verify: with the network off on
      a fresh install, names draw.

## 3. Rules, in Node tests (`src/map/markers/`)

- [x] 3.1 `places.ts`: the rows of `MAP_SQL` and `AREA_MAP_SQL` become what the map draws. Areas and sectors
      with hull, centre, merged grade counts, route count, `lone` and zooms (`areaShapes`, `crowdedTops`,
      `hullOf`); blocks with their room zoom (`roomZooms`) and "?" for an estimate; parking spots once each.
      Test first: an L of blocks gives a hull that leaves the corner out; one block gives `lone`; a block
      without a location is left out; a region over `CROWDED_TIER` gets the crowded zooms; grade counts merge
      and `none` counts as a route without a grade; a parking spot listed by two areas is drawn once.
- [x] 3.2 `bands.ts`: places that fade alike share layers. The band key, the `interpolate` on zoom that
      reproduces `fade` for an element, the zoom range of a drawn layer (half a level past its fades) and of its
      unseen copy (middle of its swap to the middle of the next), and the dot band of a block without room.
      Test first: the expression equals `fade` at every stop and halfway between, for every `Zooms` in
      `fade.ts`; MapLibre zooms are one less; no property name holds a dot.
- [x] 3.3 `features.ts`: the GeoJSON of hulls and points with the properties the layers read (key, band, image
      name, name, count, sort key), and the image name of each marker: a donut by kind, theme and a hash of its
      summary, a block by its text and theme. Test first: two sectors with the same summary share one image
      name, a changed count gives another, light and dark differ.
- [x] 3.4 `sureNames.ts`: for each whole zoom where `showsName` holds, the names that always show with their
      side and start (`placeNames`, `startPast`, widths passed in). Test first: two sectors on one spot get
      different sides; the one with more routes chooses first; a selected one stays below; nothing is returned
      for a zoom where no name is sure.
- [x] 3.5 `imageQueue.ts`: which images the map needs, in the order their tiers show from the current zoom, in
      groups of a fixed size, each drawn once per session. Test first: the tier in view comes first, then the
      next one in; a second call with the same places asks for nothing; a new summary asks for one image.
- [x] 3.6 `tap.ts`: what a tap could mean, from the keys MapLibre reports under the finger and in its 44-point
      area and the places' centres on screen, as `Hits` for `winner`. Test first: a tap 15 points from a block
      24 points wide opens it; of a dot and a full marker in reach the nearer centre wins; a faded outline takes
      no tap; a name wins over a marker only its tap area reaches.
- [x] 3.7 `selection.ts`: the box a selection must show (marker, ring and name; for an area or sector its
      outline apart from the name) and the camera move from `reveal`. Test first: a visible marker gives no
      move; one under the covered part slides at the same zoom; an outline too large zooms out and never in.

## 4. Drawing

- [x] 4.1 `src/map/markers/images.ts`: each marker image with Skia, as the web's `svg.ts` builds it: plate,
      outline, the theme's shadow, selection ring, the count drawn by Skia (it ignores the SVG's vertical text
      alignment), the donut from `buildGradeDonutSvg` without its `<text>`, parking's glyph, the dot.
- [x] 4.2 `src/map/markers/MarkerLayers.tsx` with its story: all layers mounted at once, bottom to top hulls
      (tint, preview line, in dark the shadow line, outline), previews, names in `LABEL_PRIORITY` order, dots,
      markers in `MARKER_ORDER`, the selected marker, the names that always show, and the unseen copies. Fades
      per layer, never per feature. Stories: a sparse region, a dense sector, a crowded region, a selection of
      each kind.
- [x] 4.3 `src/map/markers/usePlaces.ts`: the two reads through PowerSync's `useQuery`, mapped by 3.1.
- [x] 4.4 Taps and the camera in `MarkerLayers`: `queryRenderedFeatures` feeds 3.6, the selection goes to the
      screen, and the camera moves by 3.7 inside the free part of the map the screen passes in.
- [x] 4.5 `src/temp/map/MapScreen.tsx`: the reader's regions on the base map, framed on their blocks, with a
      stand-in for the detail sheet that names the selection and closes. Deleted with the explore tab (#1272).
- [x] 4.6 Add what cost time to `AGENTS.md`.

## 5. Volume, before the layers settle

- [x] 5.1 Drag the seeded `Volume Test` region and open its areas on the iOS Simulator and an Android phone,
      the always-shown names on, in a development build. Frame times in a build with the bundle built in are
      under Discovered.

## 6. On devices

- [x] 6.1 Every scenario of the spec at zooms 10, 12, 14 and 16 on the iOS Simulator; on an Android phone the
      markers, names, selection and the large region.
- [x] 6.2 After a zoom by pinch, double tap and camera call, close areas and sectors show their names once the
      map rests in the last level before their children take over, between whole zooms too.
- [x] 6.3 Light and dark; switching appearance redraws markers, outlines and names.
- [x] 6.4 What a screen reader finds on the map: the VoiceOver tree and spoken TalkBack.
- [x] 6.5 The sweep over the touched paths: prettier, eslint, tests, typecheck, `lint:unused`,
      `lint:duplication`, `lint:health`.

## Discovered

- [later] #1301 German: the app has no language switch yet, so names and the two words the map supplies ("Block",
  "Parking") were checked in English only.
- [later] #1289 The names that always show do not make room for the selected name: laying them out again on every
  tap took half a second on the `Volume Test` region. The web does make room.
- [later] #1289 The web hides an outline its own marker covers; the app draws it.
- [later] #1272 The selection ring's colour is a constant until the app has its colour tokens, and the map screen
  and its sheet are stand-ins.
- [you] The name font is Roboto 600, built into the app as glyph files. Another font needs `scripts/glyphs.mjs`
  run again.
- [you] Frame times on a real iPhone and the Android phone in a build with the bundle built in, and pinching
  there: no tool sends two fingers to the Android phone, so zooming was checked on the simulator only.
- On Android a layer's `icon-padding` must be a list expression: a bare number stops the map there, and draws on
  iOS.
- Moved to the shared package so both apps use one copy: the outline of an area (`outlineOf`), the ring test
  (`holds`), the sizes of a marker's layers (`plateSizes`) and a block's zooms (`sectorBlockZooms`).
- The files that draw on the map surface are left out of `lint:health`: no unit runs Skia or MapLibre, their rules
  are tested beside them.
- `MarkerLayers.tsx` became `layers.tsx`, and `sureNames.ts` is part of `names.ts`.
- [later] #1434 From the quality review: the app still holds its own copies of rules the web has (where a name starts
  beside its marker, the box a selection must show, the layers of a marker's plate and the donut's number, the
  map scale), `layers.tsx` holds several jobs and names its name layers twice, and the glyph files' version is a
  sum of lengths. One shared copy of each, the file split, and a hash.
- [later] #1434 From the code review: MapLibre lays a name's start out once per whole zoom, so with the map resting
  between two an unselected name can touch its growing outline. The open place's name hangs from the foot of its
  outline and is right at every zoom.
- [later] #1289 The map zooms past the last zoom a layer can be given on Android, where markers would vanish: the
  camera's limit belongs to the camera rules.
- [later] #1272 The stand-in map screen opens at its closest zoom on a single located block, and stays empty without
  a way back when no block is located.
- [later] #1434 Small ones from the code review: the appearance switched twice before the second style has loaded,
  the single second layout 300 ms after a group of images, `scripts/glyphs.mjs` reading a font package only the web
  declares, and a parking glyph Skia refuses being skipped where a donut throws.
- [you] `src/sync/start.test.ts` failed twice in the whole native suite with other work running on the machine,
  a different test each time, and passes alone. Not touched here.
