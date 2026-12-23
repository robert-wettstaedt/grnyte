# Native map: camera rules, filters and search

## Why

The native map draws every place, frames all blocks once, and moves on a tap. It has no owner for the camera, so
the next mover (location, an opened place) would fight the reader's hand. And a climber cannot narrow the map: the
web's route filter and its search field are missing.

## What changes

- The native map moves only through the shared camera rules (`createCamera`, `@grnyte/shared/map/camera`), the ones
  the web's map runs. The guidebook frames once, an opened place claims the camera, a hand on the map takes it.
- The filter's rules move from `apps/web` to `@grnyte/shared`, and the web imports them back: the parsed filter, the
  narrowing of blocks, the counts from their summaries, the reader's own ascents and favourites, the query's parameters,
  grade rungs, the grouping of first ascensionists, a region's tags and the framing of a place.
- A search field lies over the map, with a filter button in it. The filter opens as a form sheet with the web's
  fields. Both narrow the markers and their counts, and never hide the open place.
- While a place is open, a note above its sheet says what still narrows the map and clears it.
- Zoom buttons, and a last zoom for the map.
- Two things the markers left open: an outline its own marker covers is not drawn, and the names that always show make
  room for the selected name (`map/markers`).

The behaviour is specified in `map/camera-ownership`, `map/marker-search` and `map/route-filter`; the native
approach is `add-native-app`, design decisions 3, 16 and 37. This change adds no requirement of its own, so it
carries no spec.

## Touches

- Tables read on the device, none written: `areas`, `blocks`, `geolocations`, `routes`, `routes_to_tags`,
  `routes_to_first_ascensionists`, `topo_routes`, `files`, `ascents`, `favorites`, `first_ascensionists`, `grades`,
  `regions`, `users`, `user_settings`.
- Web entity modules, by moved imports only: `guidebook/route`, `guidebook/attributes/grade`,
  `guidebook/attributes/firstAscensionist`, `membership/region/settings`, and every file that shows a grade label.
- No URL, remote function, mutator or `manifest.id` changes, so nothing is client-breaking.

## Differences from the web

On purpose:

- An opened area is framed by its drawn outline, not by the box around its blocks, so nothing of it is cut off.
- The framing of the guidebook keeps clear of the search field and the system bars. The web's has no margin.
- The map rests between whole zooms, as it does already.
- Apply and Reset sit at the top of the sheet, where they stay in view at half height on both platforms.
- The filter holds until the app closes or the account changes. The web keeps it in the address.
- An open area keeps all its blocks under a search or filter, however deep they lie. The web follows two levels.
- While matches are still arriving, the note over the map says "Loading map…". The web spins the filter button.
- The note over an open place has no icon: its text already tells a search from a filter.
- The app holds every route once the guidebook has synced, so it never asks the server for a search. Until then it says
  that the map is loading, where the web finds a route that is not on the device ("A route not on the device").

Open, each with an issue:

- Suggestions under the search field, recent searches and the results page (#1462).
- Location (#1290), so every scenario where the reader's position owns the camera.
- Returning to an earlier view with Back, and the real place details (#1272, #1291).
- Counts "n of N" and dimmed rows on area and block details (#1329, #1330), and the filter over an area's routes
  (#1332).
- A long press that creates a place, and showing every block while placing one (#1292).
- German (#1301), the tablet layout (#1266).
- The note becomes an offer to the app's status pill once that has landed (#1270).

## Non-goals

New filters, a change to what a filter means, and any change to how the web's map looks or behaves.
