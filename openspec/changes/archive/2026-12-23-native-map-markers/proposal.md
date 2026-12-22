# Native map markers

## Why

The native base map shows tiles only. A climber reads the guidebook on the map through its markers: areas and
sectors as outlines with grade donuts, blocks with route counts, parking spots. Region layers, camera rules,
location, place details and long-press create all sit on these markers.

## What changes

- The rule that picks the side of a name (`placeNames`, `startPast`) moves from `apps/web` to
  `@grnyte/shared/map/markers/names`, so both apps place the names of close areas and sectors alike. The web
  imports it from there.
- `@shopify/react-native-skia` joins `apps/native`, with the two packages it needs beside it. Every marker image
  is drawn with it and registered with the map: donuts by a hash of their grade summary, block markers by their
  text, each per theme. Images are drawn in small groups, before their tier shows.
- The map draws areas, sectors, blocks and parking spots by the `map/markers` spec from the rows the web's map
  reads (`MAP_SQL`, `AREA_MAP_SQL`): outlines as fill and line layers, markers, dots and previews, names by
  priority, and the names that always show one level before a handover.
- Names are MapLibre text, which needs glyph files. The app carries them for one open font, so names draw with no
  network.
- A tap resolves by `winner` and selects; the camera makes the least move that keeps the selection clear of what
  covers the map (`reveal`).
- The temporary map screen shows the signed-in reader's regions with a stand-in for the detail sheet, until the
  explore tab and place details land.

The plan is `add-native-app`, design decision 3 and the `map/markers` spec, reviewed there, with the marker
spike's findings (#1364). This change adds no requirement of its own, so it carries no spec.

## Out of scope

Region layers (#1288). Camera rules, filters and search (#1289): markers show unfiltered counts from the block
summaries. Location (#1290), place details (#1291), long-press create (#1292), the explore tab and the map sheet
(#1255, #1272). The reorder map, the pickers and feed thumbnails come with their screens.
