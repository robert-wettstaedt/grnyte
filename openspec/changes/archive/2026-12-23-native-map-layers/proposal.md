# Native map layers

## Why

A region admin adds overlays such as relief services to the region's settings, and every member sees them on the
web's map. The native map shows the basemap and the markers only.

## What changes

- The rules that read stored layers and merge those of several regions (`readMapLayers`, `mergeMapLayers`,
  `mapLayerKey`, the stored schema) move from `apps/web` to `@grnyte/shared/map/layers/stored`, so both apps draw,
  drop and merge the same layers. The web imports them from there.
- The base map draws the region layers between the basemap and the markers: WMS and `{bbox-epsg-3857}` layers as
  raster sources, with their opacity, first zoom, last zoom and coverage. They are part of the map's style, because
  the map library's own source component takes no coverage.
- A button on the map opens a sheet that lists the basemap, each region layer and the markers, those in view apart
  from those out of view, and switches each one on and off.
- The OpenStreetMap credit on the map opens a sheet with the map data credits: OpenStreetMap's and those of every
  region layer, as text and safe links. `parse5` joins `apps/native` to read the stored HTML as a browser does.

The plan is `add-native-app`, design decision 3, and the `map/region-layers` spec, both reviewed. This change adds no
requirement of its own, so it carries no spec.

## Differences from the web

On purpose:

- The sheet is a list with switches, the platforms' own control, where the web has a grid of tiles. A long merged
  name wraps instead of being cut.
- OpenStreetMap's credit stays visible on the map (`map/base-tiles`) and opens the credits. The web has an info button.
- A layer shows from its first zoom on. The web shows it just past that zoom, and rests on whole zooms only.
- A layer's last zoom is held to 22, the deepest the map library takes.
- A region layer that is added or changed while the map is open shows at once. The web shows it on the next opening.
- Both sheets open low and can be pulled up. The web's credits sheet has one height.
- A credit of more than 2000 characters shows as text without links, its HTML codes unread, because parsing it could exhaust the phone.
- An `http:` address is asked for over `https:`. The web leaves that to the browser.

## Out of scope

The admin pages for region layers and their preview. Camera rules, filters and search (#1289), location (#1290), the
map sheet and the explore tab (#1272, #1255), the pickers.
