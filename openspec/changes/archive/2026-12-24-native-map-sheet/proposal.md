# Map sheet and side panel

## Why

A place tapped on the app's map opens a stand-in: a fixed box with a name and three buttons. The real surface is decided
(`add-native-app`, decision 14 and `navigation/map-sheet`) and every place screen that follows is drawn inside it.

## What Changes

- A place opens in a sheet with three heights on a phone held upright, and in a panel on the leading side in every other
  window. Both draw the same pages.
- The header has the name, one line of facts and Close. Below it: the row naming the parent, the actions, and a plain list
  of what the place holds, whose areas and blocks open in the same surface (#1291).
- Back walks the places opened. Each keeps its camera.
- A tap on the empty map lowers the sheet to its header. The place stays open and marked. Only Close, and Android's back on
  the first place, close it.
- On iOS the sheet leaves while another tab or a full page shows, and comes back with the same places and height.
- The stand-ins go: `temp/map/`, `temp/handoffs/`.

## Non-goals

- The full area, block and parking pages (#1329, #1330, #1331) and route pages: a route in the list is a plain row.
- Search results in the sheet (#1462), the location button (#1290), the topo viewer in this surface.
- Any change to the web app.

## Capabilities

### New Capabilities

None. `navigation/map-sheet` is specified in `add-native-app`, which this change edits.

### Modified Capabilities

- `map/camera-ownership`: in the app, going back to a place restores the camera it had instead of framing it again.

## Impact

`apps/native` only, with new keys in `packages/shared/messages/` if a text is missing. No table, remote function, synced
stream or web route changes, so nothing breaks for tabs that are already open. No native build is needed: every package used
is already in the app.
