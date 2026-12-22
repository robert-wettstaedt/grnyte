# Native base map

## Why

The native app has no map yet. Every later map issue (markers, region layers, camera, location, long-press
create) draws on one base map, so it comes first.

## What changes

- `@maplibre/maplibre-react-native` joins `apps/native`, with its config plugin.
- One style holds the OSM raster source. In dark appearance the raster layer is repainted to match the web's
  dark map.
- The tile policy of `map/base-tiles`: every map request carries a User-Agent naming grnyte and the app
  version, the ambient cache is raised to 200 MB, no offline pack API is used, and the OpenStreetMap credit is
  drawn on the map as text, not behind MapLibre's info button.
- A directions handoff: Apple Maps on iOS, a `geo:` intent on Android so any installed map app can answer.
- A temporary map screen at `/map` shows all of it until the explore tab lands.

The plan is `add-native-app`, design decision 3 and the `map/base-tiles` spec, reviewed there. This change adds
no requirement of its own, so it carries no spec.

## Out of scope

Markers, region layers, camera rules, location, place details and long-press create (#1287 to #1292). The
explore tab and the map sheet (#1255, #1272). The guidebook screens' own Directions buttons (#1335) call the
helper made here.
