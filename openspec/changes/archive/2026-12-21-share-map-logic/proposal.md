# Proposal

## Why

The native map (#1259) needs the rules the web map already has: how an approach path is stored, which address
a region layer's tile comes from, who may move the camera, and how a region's credit becomes safe text. Today
those rules sit in the web app, tied to OpenLayers, Svelte or the browser's DOM, so the native app would have to
write them again. This change moves them into `@grnyte/shared` before the first native map issue starts.

## What Changes

- **Approach paths.** A pure polyline codec replaces the one built on OpenLayers. The text it writes is
  byte-identical to today's, so stored paths need no migration.
- **Region layers.** One function turns a stored layer, WMS or template, into an address with
  `{bbox-epsg-3857}` in it. The web map draws WMS layers through it too and stops using OpenLayers' `TileWMS`.
- **Camera rules.** The rules for who owns the camera, and every move they make, leave the Svelte module. A
  thin web wrapper keeps the reactive reads.
- **Credits.** The rules that reduce a region's admin-written credit to text and safe links move. Each app
  supplies its own HTML parser, because React Native has no `DOMParser`.
- **Colours.** The grade colours, the ungraded colour (light and dark), the grade-to-band rule and the four
  ascent-status colours become plain values in the library. The web's CSS does not change; a test holds the
  two in step.
- `add-native-app`'s design is corrected where these decisions refine it.

The zoom tier rules and the grade donut, also listed in #1261, move with #1364 (`map-marker-family`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. What a user sees and what is stored stay the same, so the change sets `skip_specs`. The existing
`map/camera-ownership` and `map/region-layers` specs must still hold.

## Non-goals

- The zoom tiers and `buildGradeDonutSvg` (#1364).
- Any native code, including the native HTML parser for credits (#1288) and the native camera adapter.
- The static map's tile math (`apps/web/src/lib/map/layers/tiles.ts`) and the route-to-camera rules
  (`cameraTarget.ts`): no planned native issue names them.
- Reading a layer's coverage from its service (`coverage.ts`): an admin screen.
- Any change to colours, copy, stored data or the look of the map.

## Impact

- Shared package: new modules under `packages/shared/src/geo/`, `map/` and `theme/`, their `exports` and
  `imports`, a second tsconfig for the tests, and `jsdom` as a dev dependency for the credit tests (the web app
  already uses it).
- Web app: `apps/web/src/lib/map/` (`base/`, `layers/`, `locate/`, `picker/`), the explore map layout, the
  parking path editor, the map-layers admin page, and every file that imports the grade colours.
- Entity modules: area (parking removal) and grade change imports only. Region settings loses the two address
  helpers, and the event mapper decodes paths itself instead of through a cached helper.
- No table, column, mutator, remote function, route, URL or `manifest.id` changes, so nothing breaks a tab
  that was open before the deploy: it keeps its old code until it reloads.
- WMS services see the same request with the box written differently: plain commas instead of `%2C`, and
  numbers that can differ from OpenLayers' in their last digits (under a millionth of a metre). Browsers fetch
  those tiles once more because the address is new.
- i18n: no new copy.
- Overlap: #1364 edits `types.ts`, `layers.svelte.ts`, `donut.ts`, `color.ts` and the shared `package.json`.
  This change merges first and #1364 rebases.
