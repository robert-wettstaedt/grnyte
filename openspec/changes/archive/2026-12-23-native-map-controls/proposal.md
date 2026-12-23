# Native map controls

## Why

The app's map draws its controls by hand after the web app's: a search pill, zoom buttons, chips and bordered buttons.
On a phone they look foreign next to the system's own. Map apps on both platforms have no zoom buttons, keep search in
one row at the top and put layers and location at the bottom right.

## What Changes

- The map becomes the Explore tab's page. The temporary map page, its link and its Back button go.
- Search and filter share one row at the top: Apple's search field and a header button on iOS, a Material text field
  with the filter inside it on Android. The row leaves when a place opens, unless a search or a filter is on.
- The zoom buttons go. Screen readers get zoom as an action of the map.
- The layers button is glass on iOS and a Material button on Android, at the bottom right, with room for location.
- The filter and layers sheets use the platform's form controls through Expo UI's shared components. Tags and first
  ascensionists open lists of their own. Close, Reset and Apply sit in the title bar.
- The app's "narrowed by" note goes: the row itself stays and shows it.
- New dependencies: `@expo/ui` and, directly, `expo-glass-effect` and `react-native-gesture-handler`, which the handles of the grade
  range need inside a sheet. Both apps need a new native build.

## Non-goals

- Search suggestions and recent searches (#1462), the location button (#1290), the real place sheet and the side panel
  on wide windows (#1272), place details (#1291).
- The final tab bars (#1267 on iOS).
- Any change to the web app.

## Capabilities

### New Capabilities

- `map/native-controls`: which controls the app's map shows, where, and when they leave.

### Modified Capabilities

- `map/marker-search`: the indicator on a detail screen is the web app's; the app keeps its search row instead.
- `map/route-filter`: the same for the filter part of that indicator.

## Impact

`apps/native` only: the Explore tab, `src/map/`, the sheet routes, dependencies and lockfile, and possibly new keys in
`packages/shared/messages/`. `add-native-app` gives up the status pill's search and filter dismiss. No entity module, table, remote function, synced stream or web route changes, so nothing
breaks for tabs that are already open. No released app build has the temporary `/map` route.
