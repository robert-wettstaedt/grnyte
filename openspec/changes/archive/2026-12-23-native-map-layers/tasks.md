# Tasks

Paths are under `apps/native/` unless they start with `packages/` or `apps/web/`. "The spec" is `map/region-layers`.
Zooms are the shared rules' (256 px tiles); MapLibre's are one less.

Every task that names a test writes it first and sees it fail before the code exists. Removed first: the web's own
copy of the stored-layer rules (1.1) and `MarkerMap`'s own tracking of the loaded style where `BaseMap` can hold it.

## 1. Shared rules

- [x] 1.1 Move the stored-layer rules of `apps/web/src/lib/entities/membership/region/settings/settings.ts` and their
      tests to `packages/shared/src/map/layers/stored.ts`, and point the web's imports at it. Verify: the moved tests
      pass in the shared package, and the web's settings, coverage and base map tests still pass.
- [x] 1.2 The credit cases of `packages/shared/src/map/layers/credit.test.ts` as a list both parsers run.

## 2. Rules, in Node tests (`src/map/layers/`)

- [x] 2.1 `style.ts`: a merged layer as a raster source and its layer. Test first: a WMS and a template layer keep the
      box placeholder; the coverage becomes the source's bounds; the last zoom caps the source and is held to 22; the
      first zoom is one less in MapLibre, and no wider tile is asked for; no source carries an attribution; `http:` becomes `https:`; the layers sit
      between the basemap and whatever is drawn later.
- [x] 2.2 `entries.ts`: the rows of the layers sheet. Test first: basemap first and markers last; a layer outside its
      coverage or below its first zoom is out of view, whether it is switched on or not.
- [x] 2.3 `credit.ts`: a stored credit through `parse5` and `creditParts`. Test first: every case of 1.2, and a credit
      nested 10,000 deep.
- [x] 2.4 `regions.ts`: the layers of all the reader's regions, from the rows' `settings` text. Test first: regions in
      the order of their names; a blob that is no JSON or no object gives no layers and does not throw.

## 3. Drawing

- [x] 3.1 `src/map/BaseMap.tsx` takes the layers and which are switched off. Switching changes the visibility of a
      layer in place, never the style, which would drop every marker image.
- [x] 3.2 `src/map/layers/LayersSheet.tsx` and `CreditsSheet.tsx` with their stories, shown as form sheets by the
      router at the web's two heights.
- [x] 3.3 The layers button on `MarkerMap`, which rides above what covers the map; markers switched off take no taps.
- [x] 3.4 Wire the temporary map screen.

## 4. On devices

- [x] 4.1 A WMS layer and a template layer show within their regions and switch on and off, on the iOS Simulator. No tile
      is asked for outside a coverage.
- [x] 4.2 Light and dark, landscape, largest text, and the accessibility tree of the button and both sheets.
- [x] 4.3 The credit cases with links on a device, where `URL` is Expo's.
- [x] 4.4 The sweep over the touched paths: prettier, eslint, tests, typecheck, `lint:unused`, `lint:duplication`,
      `lint:health`.
- [x] 4.5 The same as 4.1 on the Android phone, after a clean review, a layer that stays off through a change of the appearance, and what TalkBack says for the button and both
      sheets.

## Discovered

- [later] #1301 German: the app has no language switch yet, so the sheets were checked in English only.
- [later] #1266 Tablet: the app is iPhone-only until then, so the sheets were not seen on an iPad.
