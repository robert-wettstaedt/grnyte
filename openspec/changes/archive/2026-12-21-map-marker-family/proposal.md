# Proposal

## Why

The explore map is the app's first screen, and the native app is about to copy it (#1287). Today its
markers speak three unrelated visual languages (area and sector rectangles with a grade donut, red block
circles, a blue parking badge), labels and markers overlap, the rectangles claim empty corners, and an area's
boundary disappears the moment its blocks show, so two neighbouring areas run together. Fixing it before
#1287 means the native app is built once, on the new design.

## What Changes

- One marker family on every map: solid shapes with a light outline, circles except for parking.
  - Area and sector markers keep the grade donut as their identity, around the route count.
  - Block markers are smaller solid dark-slate circles with a white count (or "?" for an estimated spot),
    off the grade colours. A block without routes shows "0".
  - Parking is a blue rounded square with a "P", like the road sign, the shape the web uses today.
- Areas and sectors draw as the padded convex hull of their blocks instead of a bounding rectangle; one or
  two blocks draw as a circle or capsule. One neutral tint for every hull.
- Zooming in, a parent's tint and donut fade out over about a quarter of a zoom level, above its children's
  markers fading in, while its outline stays with no max zoom; the next tier down appears one tier early, faint (sector outlines at area zoom, block dots at
  sector zoom). This replaces the hard swaps at zooms 11, 13 and 14.
- Labels are halo text below the marker, one style for every kind, never uppercase. On collision they hide
  by priority (selected, parking, block, sector, area); markers never hide to make room for labels. No clustering.
- Blocks too close together for full markers draw as small dots until there is room, the ones with more routes first.
- Tapping a marker, a dot, a name or an area's shape selects it, and the map moves only as far as needed to keep the
  selection clear of the detail sheet. It no longer centres and zooms in on every tap; opening from a list or link does.
- Selection is a state of the same marker, for blocks, parking spots, areas and sectors: larger, primary-colour ring, on top, label always shown; a
  selected area or sector also gets a primary-colour hull outline.
- Every marker gets a tap area of at least 44 pt; the topmost marker wins an overlap.
- Dark mode swaps the white marker outlines for a hairline and a soft shadow, and hull outline and tint for a light slate.
- Every map renders a kind's marker the same way: the explore map, the reorder map, the location pickers,
  the parking path editor and the `StaticMap` thumbnails in feed cards, which learn whether a point is a
  block or a parking spot.
- The tier and zoom rules and the grade donut builder move into `@grnyte/shared` (this part of #1261's
  A3.1), beside the new pure hull, zoom stop table and marker look, so the native app renders the same
  shapes.
- A native spike in `prototypes/mobile-shell` runs first and gates the PWA work: it checks that MapLibre
  React Native can render the design (donut bitmaps, collision priority across symbol layers, zoom fades).
- `add-native-app` design decision 3 is amended to point at the new markers spec, so #1287 builds the new
  design instead of matching the old PWA.

## Capabilities

### New Capabilities

- `map/markers`: how every map draws areas, sectors, blocks and parking: the marker family, hull shapes,
  tiers and fades across zoom, labels and their collision priority, selection, tap targets and dark mode.

### Modified Capabilities

- `map/block-summary`: the summaries still feed counts and donuts without the region's routes, but blocks
  carry counts only; donuts belong to areas and sectors.
- `map/camera-ownership`: selecting something on the map moves the camera only to keep it visible, and closing it leaves
  the camera alone.

## Non-goals

- Admin-drawn area polygons (a possible later override of the derived hull).
- Marker clustering.
- MapLibre variable label anchors on native (both clients use one fixed position).
- The native explore map itself (#1287, #1288); this change only amends its plan and proves feasibility.
- The rest of #1261 (polyline codec, layer URL builder, camera rules).

## Impact

- Code:
  - `apps/web/src/lib/map/base/` (`Map.svelte`, `StaticMap.svelte`, `types.ts`, `data.svelte.ts`).
  - `apps/web/src/lib/map/layers/layers.svelte.ts`.
  - `apps/web/src/lib/entities/feed/event/change/` (a point's kind for `StaticMap`).
  - `apps/web/src/routes/(app)/areas/[id]/parking/edit/StepPath.svelte`.
  - `apps/web/src/routes/(app)/areas/[id]/blocks/order/ReorderMap.svelte`.
  - The explore map layout under `apps/web/src/routes/(app)/(shell)/(explore)/(map)/`, which passes the
    selection.
  - `apps/web/src/lib/entities/guidebook/attributes/grade/chart/donut.ts`, which moves to shared; its web
    callers import it back.
  - New modules in `packages/shared/src/map/`, exported from `packages/shared/package.json`.
  - `prototypes/mobile-shell/` for the spike.
- Entity modules: area, block and geolocation DTOs are read, not changed. No table, column, mutator,
  remote function, route or URL changes, so nothing breaks already-loaded tabs across the deploy: an old tab
  keeps drawing the old markers until it reloads.
- Dependencies: none new in the web app or shared (the hull is a few lines of pure code). The spike adds
  `@maplibre/maplibre-react-native` and `@shopify/react-native-skia` to the prototype only.
- Plans: `openspec/changes/add-native-app/design.md` decision 3; issues #1287 and #1261 (A3.1).
- i18n: no new copy expected; "P" is a glyph, not a word.
