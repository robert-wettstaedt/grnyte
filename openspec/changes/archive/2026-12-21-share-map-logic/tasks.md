# Tasks

Every new test is seen red once by breaking the code it covers. "Shared tests" means `npx vitest run` in
`packages/shared`; "web tests" means `npx vitest run --project browser <files>` in `apps/web`. Each group's
"Test first" line names what is written and seen red before the code; one test, then its code, then the next.

## 1. Package setup, Mercator and the polyline codec

Test first: the OpenLayers comparison (1.4) against today's codec, so it is known good before anything moves.
Then, in the library, `toMercator` at a recorded point and above 85.06, `encodePath` for one recorded path, and
`decodePath` for the same path, an empty string and a cut one.

- [x] 1.1 Add `./geo/*`, `./map/*` and `./theme/*` to `exports` and the matching `#` entries to `imports` in `packages/shared/package.json` (modify). Verify with 1.3: its test imports through `#geo/mercator`.
- [x] 1.2 Typecheck the library without its tests (design 1): exclude `*.test.ts` and the config files from `packages/shared/tsconfig.json` (modify), add `tsconfig.test.json` for them (create), and run both in the `check` script. Verify `npm run check` passes in `packages/shared`, and that a `document` added to a library module makes it fail.
  - Apply note: if `tsconfig.test.json` extends `tsconfig.json`, reset `exclude` to `[]`, or it inherits the exclusion of the tests.
- [x] 1.3 Create `packages/shared/src/geo/mercator.ts` and its test (create): `HALF_SIZE`, `toMercator`, `fromMercator`. Test one recorded point, a round trip, and latitudes 86 and 90 against values recorded from OpenLayers. Verify the shared tests and `npm run check` pass.
- [x] 1.4 Create `apps/web/src/lib/map/base/openlayers.test.ts` (create) with OpenLayers' `Polyline` as the reference, written against today's `polyline.ts`: seeded random paths, points on a rounding boundary, negative coordinates, a latitude above 85.06, and for decoding an empty string, one cut mid-point, one with an over-long run and one of junk. Verify it passes before the codec moves, and fails when `encodePath` rounds the degrees directly.
- [x] 1.5 Create `packages/shared/src/geo/polyline.ts` and its test (create) with `encodePath` and `decodePath`; move the round-trip test and add recorded strings. Delete the web's `polyline.ts` with `decodeApproach` and its cache, and `polyline.test.ts`; map the decoded points in the event mapper, and point the parking editor, `parking.server.ts` and 1.4's test at the shared module. Verify 1.4's test still passes and both typechecks are clean.
- [x] 1.6 Decode through `decodePath` in `buildPathFeatures` and drop its `try` (`layers.svelte.ts`, modify). Verify no app file imports `ol/format/Polyline` and the web map tests pass.

## 2. Region layer addresses

Test first: the `TileWMS` comparison (2.1), red for the missing module. Then, in the library, a template layer's
address with JSON braces, one already encoded, a WMS layer's full recorded address, and a stored `BBOX` that must
not win. The hand-worked `bboxTileUrl` cases move and stay green.

- [x] 2.1 Add the `TileWMS` comparison to `openlayers.test.ts` (modify): default parameters, version 1.1.1, stored `BBOX`/`WIDTH`/`HEIGHT`/`CRS`, a value with a space and a comma, and an endpoint that already has a query, at three tiles each, one of them 5/4/24, where the two sums differ in the last digits. `BBOX` compares as numbers (design 7). It fails until 2.2 exists. Verify the failure is the missing module.
- [x] 2.2 Create `packages/shared/src/map/layers/tileUrl.ts` and its test (create) as design 3 describes; move the `bboxTileUrl` tests, with the two encoding cases now going through `layerTemplate`. Remove `BBOX_PLACEHOLDER` and `fillBbox` from `settings.ts` and `bboxTileUrl` from `layers.svelte.ts`; update `coverage.ts`, `LayerFields.svelte` and `settings.test.ts`. Verify 2.1's comparison, `coverage.test.ts` and `settings.test.ts` pass.
  - Apply note: `layers.svelte.test.ts` holds only the `bboxTileUrl` tests; delete it, since Vitest fails on an empty file. #1364 creates it again with its own cases.
- [x] 2.3 Draw WMS layers with `ImageTile` over `layerTemplate` in `createRegionLayers` and drop `TileWMS` (modify). Verify `base.svelte.test.ts` passes, and in the running app that a WMS and a template layer both draw on the explore map and on the layer's admin page at 375x667 and 1280x800.
  - Apply note: both kinds load through `loadWithoutCors`. `ImageTile`'s own `url` option sends a CORS request, and a service without CORS headers would draw blank. The comment above `loadWithoutCors` names `TileWMS`; correct it.
  - Verify note: driven at both sizes on the explore map. The template service stopped answering during the drive, so
    there its tiles were stood in for, each labelled with the bbox the app asked for; all landed in place. On the admin
    page the template layer was driven at 1280 and the WMS layer at 375.

## 3. Camera rules

Test first: `onOwnerChange` is called when a pan takes ownership and not when a move starts or ends, red because
the argument does not exist. Then the wrapper's effect test in 3.2. The moved tests prove the rest and stay green.

- [x] 3.1 Create `packages/shared/src/map/camera.ts` (create) from `camera.svelte.ts` as design 4 describes, with `MapCameraClaim`, `MapFocus` and `Bounds` from `base/types.ts`, and move `camera.svelte.test.ts` beside it as `camera.test.ts` without `flushSync`. Verify every moved test passes unchanged otherwise, and `npm run check` in `packages/shared`.
  - Apply note: `contentExtent` uses `toSorted`, which the library's ES2022 `lib` lacks; use `[...points].sort(...)`.
- [x] 3.2 Reduce `camera.svelte.ts` to the wrapper (modify), point its importers and the moved types' importers at the shared module, and add a small `camera.svelte.test.ts`: an effect reading `owner` re-runs when ownership changes and does not re-run when a move starts or ends. Verify it is red when the wrapper mirrors the whole state, and both typechecks are clean.
- [x] 3.3 Drive the `map/camera-ownership` scenarios on the explore map at 375x667 and 1280x800: first framing, open a block, pan then let its data arrive, "show on map", locate, and back. Verify each matches the spec.
  - Verify note: every step matches except one that already failed before this change, seen with the old camera file
    put back: pan, open another block, go back, close, and the camera jumps to the earlier pan.

## 4. Credits

Test first: the deep-tree cases in 4.1's note, red with `RangeError`. The moved tests prove the rest and stay green.

- [x] 4.1 Add `globals.d.ts` and the `jsdom` dev dependency to `packages/shared`, then create `map/layers/credit.ts` with `creditParts` and move `attribution.test.ts` beside it as `credit.test.ts` (create). Verify every moved test passes, and `npm run check` in `packages/shared`.
  - Apply note: the walk recurses per nesting level and only a browser's parser caps depth. Stop descending past 512 levels in both `collect` and `proseText`, with two tests on a hand-built tree of 10,000, one outside a link and one inside: without the cap it throws `RangeError`, which on native would take the map down for every member of the region.
  - Apply note: say on `CreditNode`, in two lines, what a parser must do: decode entities, lowercase attribute names, answer `xlink:href` through `getAttributeNS`, use the DOM's `nodeType` numbers, and split a link inside a link into two. Add that nested case to `credit.test.ts`.
  - Apply note: `collect` counts as a new `lint:health` finding in its new file. Simplify it; if that hurts reading, a reasoned `fallow-ignore-next-line`.
- [x] 4.2 Reduce `attribution.ts` to `parseCredit` over `creditParts` (modify), with one test that a link and a refused `javascript:` link come through. Verify the web tests pass and the credit shows with its link on the explore map.
- [x] 4.3 Say in `packages/shared/AGENTS.md` which web globals the library may use and where they are declared, and that `npm run check` typechecks (it says `npx tsc -p .`, which now skips the tests), and name `creditParts` beside the attribution path in `apps/web/AGENTS.md` (modify). Verify both name files that exist.

## 5. Colours

Test first: the comparison with `grnyte.css` (5.2), red for the names that do not exist yet; the file's values are the
independent source for the converted ones, so write no test that repeats a constant. The band cases move and stay green.

- [x] 5.1 Create `packages/shared/src/theme/colors.ts` and its test (create) with the names in design 6; move `color.test.ts`'s cases. Leave `gradeVar` and `gradeFgVar` in the web's `color.ts`; point every other import, and the `vi.mock` path in `markdown.test.ts`, at the shared module. Verify both typechecks, `grades.test.ts`, `markdown.test.ts` and the email shell test pass.
- [x] 5.2 Add `apps/web/src/lib/entities/guidebook/attributes/grade/scale/tokens.test.ts` (create), which compares every shared colour with `grnyte.css`, and replace the "keep in sync" comments in both files with a pointer to it. Verify it is red when one CSS value changes.

## 6. Plans

- [x] 6.1 Correct `openspec/changes/add-native-app/design.md` and `proposal.md` (modify): decision 1 says the credit rules take a parsed tree and the WMS builder also serves the web map; the colours bullets name `packages/shared/src/theme/colors.ts` and the `attempt` key. Verify `openspec validate add-native-app` passes.
  - Apply note: also stale in its `design.md`: the Context lines on `TileWMS`, `fillBbox` and the codec; the lines giving the tier rules and donut to #1261 (now #1364); and decision 3's "shared attribution parser", which is a shared walk over each app's own parser.

## 7. Verification sweep

- [x] 7.1 Over the touched paths: `npx prettier --write`, `npx eslint`, the shared tests, the web `browser` and `server` projects, both typechecks, `npm run lint:unused`, `lint:duplication`, `lint:health` (`npm run lint:baseline` only for entries the moves made stale), a production build, and `npm run generate -w @grnyte/web`, whose email templates now read the shared colours. Verify all clean and no generated file changed.
  - Apply note: `generate` writes the public origin into the committed email templates and stops unless it is `https`; run it with the origin those templates already carry.
  - Verify note: `generate` also reorders one column in `zql-schema.gen.ts`, which is stale on `develop`; left out.
- [x] 7.2 Run the shared mutation tests over the new modules. Verify the survivors are listed under this task, for the
      pull request to copy.
  - Run: 87.72 % of 521. Lines are in `packages/shared/src/`, a repeated line once with its count.
  - Survived (57):
    - `geo/polyline.ts`: 44, 73 (4x)
    - `map/camera.ts`: 35, 47, 82 (5x), 84, 85, 86, 87 (5x), 104, 149 (2x), 151, 157, 180, 193 (2x), 195, 198, 206, 207, 215, 222, 225, 259, 260 (2x), 275
    - `map/layers/credit.ts`: 28 (3x), 56, 73 (2x), 84, 85 (5x)
    - `map/layers/tileUrl.ts`: 43
    - `theme/colors.ts`: 19, 22, 54 (3x)
  - Reached by no test (7):
    - `map/camera.ts`: 47 (2x), 195, 215
    - `map/layers/credit.ts`: 45, 65, 97
- [x] 7.3 Drive the parking path editor (a stored path shows where it was, a new one saves and reloads), the feed card with an approach path, and a page with grade colours, at 375x667 and 1280x800. Verify each looks as before with no console errors.
  - Verify note: a parking card in the feed cannot reach its map today, because its event keeps its coordinates in `metadata` and
    the card reads `newValue`; that is older than this change. The card's `StaticMap` was drawn with two stored paths.

## Workflow follow-up

- #1364 carries #1261's tier rules and donut. Close #1261 once both have merged.
- Tell #1364 when this has merged: it rebases, drops `hull.ts`'s private projection for `geo/mercator`, and runs
  `npm run check` in `packages/shared`.
- Tell #1288 that it supplies the native HTML parser for `creditParts`, and runs the cases of `credit.test.ts`
  through that parser and Expo's `URL`.
