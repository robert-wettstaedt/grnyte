# Native topo viewer

## Why

The app has no way to show a topo: the photo of a block with its route lines. The block, sector and route pages that
follow (#1328) draw their thumbnails with the viewer's drawing component, so it comes first. The plan is `add-native-app`,
decision 6 (the viewer), decision 14 (its surface), decision 31 (one drawing component) and the details sheet decided on
2026-12-23 in #1298.

## What Changes

- A topo page at `/blocks/[id]/topos/[topoId]`: the photo with the route lines of the shared path model over it, pinch,
  double tap and pan as in the photo viewer.
- A tap on a line, its number or a start hold marks that line and dims the others, as in the web app. A row in the list
  does the same.
- The routes of the photo stand in a sheet that does not lie over the photo: as it comes up, the photo moves up and
  shrinks into the room that is left, and follows the finger. In a window that is wide or low the list is a panel beside
  the photo.
- The steps to the block's other topos stand in the sibling bar.
- The details sheet is one component under `ui/sheet/`, for the media viewer (#1468) too.
- The drawing is one component without gestures, for the thumbnails of #1328.
- `orderRoutesByTopo` moves from the web app to `@grnyte/shared/topo/order`, so both apps number lines the same.
- A temporary list of topos, opened from the debug screen, until a block page links to its own.

## Non-goals

- The topo editor, the report of a topo and the link to a route's page: those screens are not built. Their entries say so.
- Thumbnails (#1328) and the media viewer's use of the sheet (#1468).
- Any change to what the web app shows.

## Capabilities

### New Capabilities

- `topo/native-viewer`: what the app's topo page draws and how its list makes room for the photo.

### Modified Capabilities

None.

## Impact

`apps/native`, and `packages/shared/src/topo/` with the web app's imports of the moved module. No table, remote function,
synced stream or web route changes. No native build: `react-native-svg`, gesture-handler and Reanimated are in the app.
