# Design

## Context

See `proposal.md` for why. Web paths below are relative to `apps/web/src/lib/` unless they start with `apps/` or
`packages/`. The facts that shape the approach:

- `@grnyte/shared` is raw TypeScript with no build step. It exports only `./powersync/*`, and its AGENTS.md
  forbids Svelte, `$lib` and any platform SDK. Its tsconfig asks for no DOM types (`lib: ["ES2022"]`,
  `types: []`), but they get in: the tests are part of the program, `vitest` pulls in `@types/jsdom`, and that
  references `lib.dom`. So `document` in a library module typechecks today. Without the test files it does not.
- `map/base/polyline.ts` wraps OpenLayers' `Polyline` format. `encodePath` projects each point to EPSG:3857
  metres and OpenLayers projects it back before rounding. That detour shows in the output: over 20,000 random
  paths, a pure encoder that repeats it matched every time, while one that rounds the degrees directly differed
  on 7,423 (half of the paths were built to sit on a rounding boundary).
- OpenLayers' decoder never throws on a string. A path cut in the middle of a point ends in a `NaN` coordinate.
- `createRegionLayers` (`map/layers/layers.svelte.ts`) draws a template layer with `ImageTile` and
  `bboxTileUrl`, and a WMS layer with `TileWMS`. Both classes default to the same tile grid, wrapping and
  interpolation. For a WMS layer `TileWMS` sends, in this order: `REQUEST`, `SERVICE`, `VERSION`, `FORMAT`,
  `STYLES`, `TRANSPARENT` (defaults that a stored parameter overrides in place), then other stored parameters,
  then `WIDTH`, `HEIGHT`, `CRS` (`SRS` below version 1.3) and `BBOX`, which always win. It computes a tile's
  top edge from the bottom one, and `bboxTileUrl` the bottom from the top, so the numbers in `BBOX` differ in
  their last digits on most tiles, by at most about 1e-8 metres.
- `fillBbox` (`entities/membership/region/settings/settings.ts`) also percent-encodes characters such as the
  braces of a JSON parameter, because ArcGIS refuses them raw. It does so after filling the box. MapLibre
  fills the box itself, so on native nothing runs after the fill.
- `createCamera` (`map/locate/camera.svelte.ts`) holds plain rules and three `$state` values: the owner, whether
  anything was framed, and a count of running moves. Every internal read goes through `untrack`. `Map.svelte`
  reads only `owner` and `isFollowingLocation`; nothing outside the module reads `hasFramed`, and only tests
  read `isFraming`.
- `parseCredit` (`map/layers/attribution.ts`) needs `DOMParser` and `Node`, which React Native lacks, and `URL`,
  which the native app gets from Expo's runtime.
- The grade colours live in `entities/guidebook/attributes/grade/scale/color.ts` as hex and again in
  `apps/web/src/grnyte.css`, kept in step by a comment. The dark ungraded value and the ascent-status colours
  exist only in the CSS, as `oklch`, which React Native cannot parse.

Nothing here reads or writes a table: no synced stream, server read, mutator or remote function changes, and
there is no schema change.

## Goals / Non-Goals

**Goals:**

- One implementation of each rule, tested in the library, used by the web app from day one.
- Paths already stored, and paths newly drawn, keep the exact text they have today.

**Non-Goals:**

- A map abstraction over OpenLayers and MapLibre. Each app keeps its own rendering.

## Decisions

### 1. Layout in the package

```
packages/shared/src/
  globals.d.ts          URL, the one web global the library uses
  geo/mercator.ts
  geo/polyline.ts
  map/camera.ts
  map/layers/tileUrl.ts
  map/layers/credit.ts
  theme/colors.ts
```

`package.json` gains `./geo/*`, `./map/*` and `./theme/*` in `exports`, and the matching `#` entries in
`imports`; `*` matches slashes, so `map/layers/` needs no entry of its own. #1364 adds five modules directly
under `map/` (`tiers`, `donut`, `hull`, `fade`, `look`). With `camera.ts` and `layers/` that folder then holds
seven, the cap, which is why the coordinate code sits in `geo/`.

Web files import from `@grnyte/shared/...` directly. No web file re-exports a shared one.

The library is typechecked without its tests, so a browser global in it is an error: `tsconfig.json` covers
`src` minus `*.test.ts`, a new `tsconfig.test.json` covers the tests and the config files, and the `check`
script runs both. `globals.d.ts` declares the few `URL` members `credit.ts` reads; the test program leaves it
out, since it gets `URL` and `DOMParser` from the DOM types. Alternative rejected: accepting DOM types in the
library, because the first sign of a browser-only call would then be a crash on native.

### 2. Mercator, then the codec

`mercator.ts` holds `HALF_SIZE`, `toMercator` and `fromMercator`, with OpenLayers' own arithmetic: radius
6378137, and `y` clamped to OpenLayers' `MAX_SAFE_Y` (`RADIUS * ln(tan(π / 2))`), not to the edge of the square
map. Both functions take and return `[x, y]` tuples, so degrees come as `[long, lat]`, the GeoJSON order. The
codec, the camera and `bboxTileUrl` all use them, and #1364's hull drops its private copy for them. The two latitude helpers in `pinFrame.ts` stay: they
work in fractions of the world, not metres, and serve one web preview.

`polyline.ts` holds `encodePath` and `decodePath`, so the web file goes away. `encodePath`
keeps the metres detour, with a one-line comment saying why. `decodePath` returns what OpenLayers returns,
truncated input included. `buildPathFeatures` in `layers.svelte.ts` decodes through it too, which removes the
last use of `ol/format/Polyline` outside a test.

`decodeApproach` is removed, not moved. It wraps `decodePath` in a cache and a `try`. A pure decode of a
101-point path takes about 0.01 ms, so the cache saves nothing, and `decodePath` never throws on a string,
which is all the writers accept. The event mapper, its one caller, maps the points itself. The `try` in
`buildPathFeatures` goes for the same reason. The one in `parking.server.ts` stays: it guards a delete.

Alternative rejected: rounding the degrees directly. It is simpler and as accurate, but the same drawn path
could differ in its last digit from the one stored today, and #1261 asks for identical bytes.

### 3. One address per region layer

`tileUrl.ts` holds `BBOX_PLACEHOLDER`, `layerTemplate(layer)`, `fillBbox(template, box)` and
`bboxTileUrl(template, z, x, y)`.

- `layerTemplate` takes the stored layer (structurally: `type`, `url`, `params`) and returns an address ready
  to request once the box is filled. For a template layer it percent-encodes what `fillBbox` encodes today,
  except the placeholder. For a WMS layer it builds the query in the order listed under Context.
- `fillBbox` only replaces the placeholder. Its callers, `bboxTileUrl` and `coverageImageUrl`, pass it a
  `layerTemplate` result. Encoding before the fill is what lets MapLibre take the same string.
- `createRegionLayers` uses `ImageTile` for both kinds, so `TileWMS` leaves the app code. The builder then has
  a user today, and a mistake in it shows on the web map rather than first on native.

`coverageImageUrl` keeps its own WMS branch: it asks for one image at a given size, not a tile.

Alternative rejected: leaving the web map on `TileWMS`. That keeps two rules for one address and ships a
function only tests call.

### 4. The camera rules without runes

`camera.ts` takes the whole of `createCamera`, with `canMove`, `nextOwner`, `claimKey`, `contentExtent`, and
the types `MapCameraClaim`, `MapFocus` and `Bounds` from `map/base/types.ts`. Its state is plain variables, so
every `untrack` goes. It takes one new argument, `onOwnerChange(owner)`, called on each assignment of the owner.
`hasFramed` stops being readable from outside, since nothing reads it.

`camera.svelte.ts` becomes a wrapper: it creates the shared camera, copies the owner into a `$state.raw`, and
redefines the `owner` and `isFollowingLocation` getters on the camera to read that copy. Only the owner is
reactive, as only the owner is read reactively. Mirroring the whole state in one value would re-run
`Map.svelte`'s framing effects each time a move starts or ends.

`CameraView` still takes EPSG:3857 metres. OpenLayers' `View` matches it as is, and a MapLibre adapter converts
with `fromMercator`. Zooms stay the web's, counted on 256 px tiles, as in #1364's tier rules; MapLibre counts
on 512 px tiles, so its adapter subtracts one. `cameraTarget.ts` stays in the web app: it reads the open route
and is not part of `createCamera`. Alternative rejected: degrees in the interface, which would put an adapter and a
conversion on the web path for no gain there.

Alternative rejected: moving only the four pure functions. The zoom floor, the count of running moves and the
repeat check are the parts with past bugs behind them, and native would have to rebuild them.

### 5. Credits over any parsed tree

`credit.ts` exports `creditParts(root)`, `CreditPart` and `CreditNode`, the few node members the walk reads
(`nodeType`, `childNodes`, `textContent`, and for an element `tagName`, `getAttribute`, `getAttributeNS`). A
browser `Node` fits it. `map/layers/attribution.ts` keeps `parseCredit(html)`, which parses with `DOMParser` and
calls `creditParts`. The rules that decide which links are safe exist once, and they hold for any parser: the
address checked is the address returned, and only `http` and `https` pass. A parser that reads markup
differently from a browser can lose or alter a link but not let a bad one through.

The existing tests move to the library and run there under `jsdom`, through a per-file environment comment.

Alternatives rejected: a JavaScript HTML parser in both apps, which adds weight to the web and can read markup
differently from the browser; a hand-written parser, for admin-written input that must stay safe.

### 6. Colours as plain values

`theme/colors.ts` holds `GRADE_COLORS`, `UNGRADED_COLOR`, `UNGRADED_COLOR_DARK`, `ASCENT_STATUS_COLORS`,
`GradeBand`, `getGradeBand` and `getGradeColor`. The web's `scale/color.ts` keeps `gradeVar` and `gradeFgVar`,
which name CSS properties.

`ASCENT_STATUS_COLORS` is keyed by the stored ascent types, `attempt`, `flash`, `redpoint` and `repeat`.
`attempt` is the web's `--st-proj`; the key is not `project`, which CONTEXT.md uses for something else. These
and the dark ungraded value are the sRGB hex of the `oklch` tokens in `grnyte.css`. Hex, because React Native
parses it.

A web test reads `grnyte.css`, follows `var()`, converts `oklch` and compares every value. It replaces the
comments that ask a person to keep both in step, and it is the only user of the new values until the native app
reads them. The CSS stays the source for the web.

### 7. Proving nothing changed

- One web test, `apps/web/src/lib/map/base/openlayers.test.ts`, compares the shared codec with OpenLayers'
  `Polyline` and `layerTemplate` with `TileWMS`, over fixed and seeded random inputs. OpenLayers stays a
  dependency of the web app, so the comparison costs nothing to keep. WMS addresses compare by their decoded
  parameters in order; `BBOX` compares as four numbers within a millionth of a metre. Alternative rejected:
  computing the edges in OpenLayers' order, which would change every template address instead.
- The library's own tests hold recorded strings, so they need no OpenLayers.
- Tests sit at the exported functions, and expected values come from outside the code under test: OpenLayers'
  output, hand-worked tile extents, `grnyte.css`, or a recorded string. The camera is tested through
  `createCamera` with a recording `CameraView`; `isFraming` stays because those tests read it.

## Risks / Trade-offs

- [A WMS service that refuses plain commas in `BBOX`] → The WMS standard writes them plain and template layers
  already send them; the drive checks a real WMS layer.
- [`Math.tan` and `Math.exp` may differ in the last bit between JavaScript engines, so a path drawn on native
  could round differently from one drawn on the web] → This holds between browsers today, and the difference is
  one unit in the fifth decimal, about a metre.
- [#1364 changes the same files] → This change merges first and #1364 rebases. #1364 owns the marker, hull,
  label and tap code and moves the zoom constants, so they stay in `base/types.ts` here. This change edits
  `donut.ts` and `types.ts` only where a moved name forces it.
- [Many files change one import for the colours] → Typecheck finds a missed one, except the module path in
  `markdown.test.ts`'s `vi.mock`, which the tasks name.
