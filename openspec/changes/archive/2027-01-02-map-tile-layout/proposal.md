# Proposal

## Why

After a filter, a reset or a search the native map hands every place of the region to MapLibre again. On an Android phone
in a release build, with about 2,900 points and 1,100 outlines at sector zoom (z11), MapLibre then needs 0.6 to 0.8 s
before it draws the first new marker. That is a third to a half of the wait since #1898 made the JavaScript work shorter.

## What Changes

- The map first gets the places in view with a small margin, and the whole region as soon as their fade is over.
- A marker or outline out of view can be missing for about a second if the reader moves the map right after the markers changed. It
  then shows by itself. The map never shows a marker from before the filter there.
- The look and the length of the fade stay as they are.

## Non-goals

- The JavaScript work before the hand-over (#1898) and the sign that the map is busy (#1882).
- Fewer names or markers at any zoom. Measured: leaving the names out makes no difference.
- A faster change with the whole region in view: everything is in view there.
- A patch of MapLibre or its React Native library.
- A change to the save code. The save of an area's name (#1665) is measured here in a release build, and its result goes to that issue.

## Capabilities

### New Capabilities

- none.

### Modified Capabilities

- `map/native-controls`: "Markers fade when the map narrows" says what a move right after a change may show.

## Impact

`apps/native/src/map/markers/`. No entity module, route, table, URL, remote function or message changes, and nothing is
client-breaking. It ships over the air: no native code changes.
