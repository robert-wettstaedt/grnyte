# Proposal

## Why

On an iPhone the map's search can stay on the screen without a way out: the list covers the map, the tab bar is hidden and
the X beside the field is gone (#1880). iOS has ended its search, and the app was not told.

## What Changes

- On iOS 27 the app hears of every end of the system's search that leaves the field empty, also where the X is not reported.
  The list and the hidden tab bar follow as they do today.

## Non-goals

- The look of the search and of its results.
- Android, whose field and way out are the app's own.
- A drag on the list. It closes the keyboard and keeps the X.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `map/native-controls`: a new requirement, that the search list never outlives the system's search.

## Impact

- `patches/react-native-screens+4.31.0.patch`, the part for the search bar. A new native build for iOS is needed.
- No JavaScript, text, route or table changes. Client-breaking: nothing.
