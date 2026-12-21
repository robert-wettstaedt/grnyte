# Design

## Context

See proposal.md for why. The explore map (`apps/web/src/lib/map/base/Map.svelte`) builds four tier layers
from `TIERS`, each a `createTierLayer(min, max)` with a hard `minZoom`/`maxZoom`:

| Tier             | Zooms    | Holds                                                         |
| ---------------- | -------- | ------------------------------------------------------------- |
| `areaTier`       | below 11 | each block's outer area, or in a crowded region its top level |
| `middleTier`     | 11 to 13 | a crowded region's usual outer areas                          |
| `sectorTier`     | 11 to 14 | sectors of blocks outside crowded regions                     |
| `lateSectorTier` | 13 to 14 | sectors of blocks in crowded regions                          |

A region is crowded when it has more far-view shapes than `CROWDED_TIER` and thinning to a higher level
reduces that count; `data.svelte.ts` marks its blocks in `thinned`. Blocks show from 14 (`BLOCK_ZOOM`), labels from 15. Each tier entry is a `TierEntry`
(`data.svelte.ts`) whose `bounds` (from `boundsOfCoords` + `withPadding`) `buildTierFeatures` turns into a
rectangle with `fromExtent`, carrying a donut icon from `buildGradeDonutSvg`; nothing else reads `bounds`
(the open route is framed by `framing()` in `cameraTarget.ts`, from its own extent). Blocks, parking and approach paths are
`createBlockLayer`, `createParkingLayer` and `createPathLayer` in `map/layers/layers.svelte.ts`; the parking
marker is a rounded-square badge (`parkingMarkerSvg`). No layer declutters. Taps go through
`forEachFeatureAtPixel` in `Map.svelte`, which returns the topmost feature first; an OpenLayers polygon takes
hits even with a transparent fill. Only the parking layer has an invisible hit circle. The explore layout
passes `selectedBlockId` on `blocks/` routes only.

A tap opens a route. The route claims the camera and yields a focus (`cameraTarget.ts`), and `applyFocus` in the shared
`map/camera.ts` centres a block or parking spot at zoom 16 or closer and fits an area to its blocks at 15 at most. The web view sets `constrainResolution`, so it only rests on whole
zooms.

Other maps: `ReorderMap.svelte` draws its numbered markers as focusable `<button>` elements in OpenLayers
overlays (keyboard order, list sync, and the `.reorder-pin` check that stops auto-fit), with parking and path
from the shared factories. `StaticMap.svelte` (feed card thumbnails) draws HTML spans for `StaticMapPoint`s
built from the feed's `ChangeMapPoint`s (block and parking location changes) and, for a new block, inline in
`EventCard.svelte`; none carries a kind.
The parking path editor (`areas/[id]/parking/edit/StepPath.svelte`) draws the parking start through
`createDrawnPathLayer`. The location pickers render existing blocks and parking through `Map.svelte`, with a pin
fixed at the map centre marking the picked spot.

`@grnyte/shared` (`packages/shared`, raw TypeScript, at most 7 modules per folder, no imports from the web
app or any platform SDK) holds the camera rules (`map/camera.ts`), the Web Mercator maths (`geo/mercator.ts`) and the
grade colours (`theme/colors.ts`) since #1261. Its task A3.1 was to move the tier rules and the donut there for the
native app too; this change does that part.
`prototypes/mobile-shell` is a standalone Expo app, outside the npm workspaces; it had neither MapLibre nor Skia before this change.

Reads are unchanged: blocks, areas and block summaries come from the device's synced PowerSync streams as
today. No mutator, remote function, table or column changes: no schema change, no backfill.

## Goals / Non-Goals

**Goals:**

- Pure rules both clients render from: tier zooms, per-entity fade stops, the hull, the marker look and the
  label priority, in `@grnyte/shared/map`.
- The web renders `map/markers` by reshaping the existing layer factories, not copying them.
- The native spike proves MapLibre React Native can render the same before the web work starts.

**Non-Goals:**

- Pixel identity between OpenLayers and MapLibre text; the same shapes, sizes, colours, zoom stops and
  priorities are the bar.
- Which markers a filter or search shows (`map/route-filter`, `map/marker-search`).
- The location pickers' centre pin: a tool for choosing a spot, not an entity marker.

## Decisions

### 1. Shared module layout

`packages/shared/src/map/` gains `tiers.ts` and `reveal.ts` (decision 4) beside `camera.ts`, and a `markers/` folder for
the rest, because a folder holds at most 7 modules. Logic has its test beside it:

- `tiers.ts`: the zoom constants moved from `apps/web/src/lib/map/base/types.ts` (`SECTOR_ZOOM`,
  `LATE_SECTOR_ZOOM`, `BLOCK_ZOOM`, `BLOCK_LABEL_ZOOM`, `CROWDED_TIER`, `ENTITY_FOCUS_ZOOM`); web callers
  import from `@grnyte/shared/map/tiers`.
- `donut.ts`: `buildGradeDonutSvg` and `computeDonutSegments`, moved from
  `entities/guidebook/attributes/grade/chart/donut.ts`. They read the grade colours from `#theme/colors`.
- `fade.ts`: per-entity fades. Every area, sector and block carries two zooms: `fullFrom`, where its tier
  is in full view, and `handover`, where its children take over (blocks have none). `fade(element, zoom,
entity)` returns an opacity for each drawn element (tint, outline, marker, label, preview), linear over the
  `SWAP_ZOOMS` (a quarter zoom level) that end at those points: parent and child cross over together and are done at
  the handover itself. It must end there, not start: the web view rests on whole zooms, so a swap that starts at 14
  would leave the blocks unseen until 15. A block's name shows from `BLOCK_LABEL_ZOOM` (15), as today; only a selected block's shows as soon as
  blocks are in full view, because a tap no longer zooms in. A shape's outline stays at full opacity once in. A
  child's preview starts one tier before its own `fullFrom`. The tiers give each entity its zooms:

  | Entity                                        | `fullFrom`                                                                    | `handover` |
  | --------------------------------------------- | ----------------------------------------------------------------------------- | ---------- |
  | area (normal region)                          | 0                                                                             | 11         |
  | crowded top level                             | 0                                                                             | 11         |
  | crowded top level that is also the usual area | 0                                                                             | 13         |
  | crowded usual area                            | 11                                                                            | 13         |
  | sector (normal)                               | 11                                                                            | 14         |
  | sector (crowded)                              | 13                                                                            | 14         |
  | sector at a region's root (no area above it)  | 0                                                                             | 14         |
  | block                                         | 14, preview from its sector's `fullFrom` but never below 11 (13 when crowded) | none       |
  | parking                                       | 14                                                                            | none       |

  Every block's parent is a sector (creating a block under a still-untyped area turns that area into one,
  `block/write/save.server.ts:28`), so every area hands over to sectors and every block previews from its
  sector. A sector at a region's root is its own far view: it stays in full view from 0 until its blocks take
  over at 14, as `data.svelte.ts` (`outer`) keeps it in the area tier today. A crowded region's blocks therefore preview from 13, not 11. There are only three distinct handover zooms (11, 13, 14), which
  keeps MapLibre to a few layers, one set per pair of zooms (decision 7).

- `hull.ts`: `paddedHull(points, padMetres)` returns a closed ring in lon/lat. It projects to Web Mercator
  metres (plain maths, no OpenLayers), puts a 32-point circle of the pad radius (scaled by Mercator at the
  area's latitude) around each point, takes the convex hull of all of them (monotone chain), and projects
  back. One point gives a circle and two a capsule, with no special case.
- `look.ts`: sizes per kind, parking's corner radius and "P" path, outline and fill colours per theme, the hull tint, the
  label halo, the 44-point tap size, and as data the label priority and the marker order (who draws on top).

- `shapes.ts`: which regions are crowded, and which zooms each area and sector gets.
- `tap.ts`: `winner`, the marker a tap opens (decision 4), and when a block's marker and name show.
- `room.ts`: `roomZooms(blocks)` gives each block of a region the zoom from which it is a full marker: once 28 points
  (marker, outline and a gap) separate it from every block with more routes, an exact location first on a tie, then the one created first (the lower id; a block not yet uploaded has a negative id and counts as the newest). Rounded
  up to half levels, so a native map needs one layer per step, and capped at 20 so blocks on one spot stay reachable.
  A dot is drawn with `fade` as if it were its own marker's parent (`fullFrom` 14, `handover` the room zoom),
  only for blocks whose room zoom is above 14. The rule holds on the explore map and the pickers; the reorder map and the
  feed thumbnails draw every block in full.

Alternative considered: let the map engine's collision pick the full markers. Rejected: the result differs between
OpenLayers and MapLibre and can change while panning. Counting only the neighbours that are full markers themselves
was measured too and freed at most two more markers of 55.

Alternative considered: a fade over a whole zoom level, starting a level early. Rejected after the spike: both
generations of markers piled up around each handover, blocks covering their sector.

Alternative considered: keep the fade table and hull in the web app until #1261. Rejected: the fades build on
the tier zooms, and the native app needs all of it.

### 2. Web layers and collision

`TIERS` and its four `createTierLayer` layers become one hull layer below everything, holding every area and
sector hull as a polygon whose `fullFrom` and `handover` sit on the feature. Above it, in one `declutter`
group, from top to bottom:

1. One marker image layer: area and sector donut markers, block markers and parking markers, images with
   `declutterMode: 'obstacle'` so they always draw and reserve their space; the count is part of the image, as in the
   donut, because OpenLayers draws every text of one `zIndex` after all its images, so a covered count would show through
   its neighbour. Style `zIndex` follows `look.ts`'s marker
   order (area, sector, parking, block), so a parent covers its children until it is gone; previews lie below.
2. One label layer: every label as halo text, `declutterMode: 'declutter'`, style `zIndex` from `look.ts`'s
   priority, the selected label as `'obstacle'`. That one is
   drawn by a layer of its own above the markers, or its neighbours would cover it.

OpenLayers declutters a group top layer first and, within a layer, higher style `zIndex` first
(`ol/layer/BaseVector` docs, ol 10.10). Markers are therefore placed before any label, so no label draws
over a marker, and labels give way to each other by `zIndex`. `createBlockLayer` and `createParkingLayer`
become style builders feeding these two layers; the path layer stays as it is.

A phone cannot run these layers again on every frame for thousands of places, so they are not on the map themselves:
`MarkerPicture` paints them into two pictures, the outlines with the paths and the names with the markers, and moves
those between paintings. In a zoom the outlines stretch, while each marker and name is put in its new place at its own
size. `updateWhileAnimating` and `updateWhileInteracting` were tried first and dropped frames. The style functions read
the zoom, call `fade`, and cache their styles per marker, selection and opacity rounded to a tenth.

`TierEntry` drops `bounds` (and `withPadding` goes) for the hull ring from `paddedHull`. A sector at a
region's root is in both `areaTier` and `sectorTier` today; the per-entity zooms give it one feature.

### 3. Fades through style functions, not layer opacity

Tint and outline share a feature but fade differently (the outline stays), and entities in one layer hand
over at different zooms, so layer opacity cannot do it. Each style's colours multiply by `fade`'s opacity.

### 4. What takes a tap

An area or sector takes a tap anywhere inside its hull, or on its marker, only while it is in full view
(`inFullView`); a block or parking marker likewise. `inFullView` passes taps from parent to child halfway
through the swap, so there is no zoom where both or neither take them. Previews and outline-only hulls take
none. The web finds what is near the finger from the markers' centres and the outlines (`hitsAt`), and the shared
`winner` picks one by that rule at the current zoom, so a tap on a faint block dot inside a sector opens the sector, and a tap
on empty map at block zoom opens nothing.

Every kind's name takes taps for as long as it shows, an area's or sector's also after its marker has handed over. Order under the finger: a marker drawn there, a
name, a marker reached only by its 44-point area, a hull. Where an area and a sector at a region's root overlap, the
sector's outline is drawn on top and takes the tap.

With a dot in the tap area, and no marker or name under the finger, the centre closest to the finger wins instead of
the topmost marker.

After any of these taps `reveal(box, free, centre)` in `packages/shared/src/map/reveal.ts` gives the least camera move:
`box` is the selection on screen (the hull, or the enlarged marker with its name), `free` the map that the sheet at its
opening height and the controls leave. It returns no move, a slide, or a zoom out with a slide; only an area or sector
may zoom out. The web rounds a zoom out down to a whole level and computes the slide for that level, or its view would
snap back on the next touch.

On a phone the free part is a short strip above the sheet, crossed by the previous and next buttons. A block or parking
spot goes beside those buttons, which leaves it below the search bar once the sheet has closed. An outline is too wide
for that, so it goes above them. A parking spot has no such buttons. Where the sheet leaves less than a tap area's height, as
on a phone held sideways, the map does not zoom out.

On the web the tap still opens a route, and the route still claims the camera, so a late location fix stays out. But for
a claim that came from a map tap the explore layout withholds the focus (`effectiveFocus`, so a restored view cannot step in for it), and `Map.svelte` runs the `reveal` move through
`camera.ts`, which counts it as its own framing. "Show on map", a list, a link and going back to the entity frame as
today. `canShowOnMap` reads the focus before it is withheld, or the button would vanish after every tap.

Closing the sheet leaves the map where it is, by its close control or by going back with the browser or the phone, which
is a common way to close a sheet. Today it can jump: both go back in history, and the `popstate` branch of the explore
layout then restores the camera saved before the tap. That branch skips the restore when the reader comes from a detail
over the map, and still restores when they come from another screen. When it skips, it saves the current view on the entry, or a later
return to that entry would restore the camera from before the tap. The cost: going back no longer undoes the move.

Alternatives considered: always centring, as Google's Android SDK does by default. Rejected: the map moves on every tap
while a reader compares blocks. Zooming in on a tapped dot. Rejected after trying it: no other marker does it, and the
selected block is full size anyway. The cost is that a reader who hits the wrong dot has to zoom in by hand.

### 5. Selection

`BlocksMapProps` gains `selectedAreaId` and `selectedParkingId`, set by the explore layout from the open
`areas/` or `parking/` route the way `selectedBlockId` is set from `blocks/` routes. The three-way choice moves
into a pure helper beside `cameraTarget.ts` so it can be tested. The selected marker is its kind's shape at
about 1.3 times, glyph or count included, with a primary-colour ring of that same shape and the highest `zIndex`; its label is an `'obstacle'`; a selected
area's or sector's hull outline turns primary. Once its marker has handed over, a selected area's or sector's name
moves from the middle to just below the outline: it always draws, and in the middle it would cover its own blocks.

### 6. Every map draws the same kinds

- `ReorderMap.svelte` keeps its `<button>` overlays and their keyboard and list wiring; their classes take
  sizes and colours from `look.ts`, with the position as the count.
- `StaticMapPoint` and `ChangeMapPoint` gain `kind: 'block' | 'parking'`, set where the feed builds them
  (`entities/feed/event/change/change.ts` and its callers, and `EventCard.svelte`'s new-block point). A feed
  card's block marker carries no count, as its point has none. `StaticMap.svelte` draws each point as its kind's
  marker from `look.ts`; `from` and `gone` and the estimated "?" are state styles of it.
- The parking path editor's start point draws as the parking marker.
- The pickers' existing blocks and parking follow through `Map.svelte`; their centre pin stays.

### 7. Native: the spike, then the amendment

The spike in `prototypes/mobile-shell` adds `@maplibre/maplibre-react-native` (11.5 or later, for feature
state) and `@shopify/react-native-skia`, and resolves `@grnyte/shared` from `../../packages/shared/src`
through Metro `watchFolders` and a resolver alias plus a `tsconfig` path. It renders one seeded test region
from a JSON fixture. It passes when:

- a Skia-rasterized donut registers as a map image and draws in a symbol layer;
- marker icons in a layer above the label layer allow overlap among themselves yet block labels while solid,
  labels give way across kinds by layer order and within a layer by `symbol-sort-key`;
- hull tint and outline fade with an `interpolate` on zoom that covers the handovers (11, 13, 14);
- a 44-point tap resolves to the topmost marker, and taps follow decision 4.

Results go to `prototypes/mobile-shell/probe-results/`. A failure stops the change before any web task. Then
`add-native-app` design decision 3 is amended: markers follow `map/markers` and `@grnyte/shared/map`, hulls
are fill and line layers with no `maxzoom`, shapes that share `fullFrom` and `handover` share layers, each
fading by an `interpolate` with constant outputs from `fade.ts`. Outputs read from the feature do not work:
MapLibre samples those at whole zooms only. Each group of markers
is one drawn layer that ignores placement, plus an unseen copy that blocks labels from the middle of its own swap
to the middle of the next. Splitting the drawn layer by phase makes the markers blink at each handover.

## Risks / Trade-offs

- [OpenLayers redraws vector styles every animation frame with `updateWhileAnimating`] → Styles are cached by
  kind, selection and rounded opacity; frame time is measured on the largest seeded region with a 4x CPU
  throttle.
- [A convex hull overshoots a crescent-shaped crag] → Accepted; admin-drawn shapes stay a possible later
  override.
- [Neighbouring hulls overlap] → Both outlines draw and each name sits inside its own hull; taps go to the one
  on top, as with today's rectangles.
- [MapLibre Native lacks a property the design needs] → The spike runs before any web task.

## Migration Plan

Nothing stored changes. Deploying the web app switches the look; an open tab keeps the old look until it
reloads. Rollback is a revert. #1261 drops A3.1's tier rules and donut once this lands.
