# Proposal

## Why

"Belongs to" stands above the topo and the actions of a route and above the actions of a place (#1900). What a reader looks at or does comes first; the parent is a link to another place, like the rows further down.

## What Changes

- A route's page shows the topo, the distance, the actions and then "Belongs to", before the tags.
- A place on the map shows the distance, the actions, a parking spot's coordinates and then "Belongs to", before its rows.
- While a route's page loads, only boxes stand in for its parts. The block's name no longer shows early: it would move once the parts above it are known.

## Capabilities

### Modified Capabilities

- `guidebook/native-place-rows`: where the parent stands.
- `guidebook/native-route-references`: where the block stands.

## Non-goals

- The look of the row and its press effect (#1886).
- A topo on the sheet of a block (#1330, #1328).
- The coordinates row and the distance line (#1753).

## Impact

`RouteBody`, `RouteScreen` and `PlaceBody` in the native app. No new component, no data, no native code.
