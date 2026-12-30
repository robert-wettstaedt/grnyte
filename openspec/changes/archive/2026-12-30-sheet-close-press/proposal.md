# Proposal

## Why

The close button of a sheet in the feed sometimes does nothing, although its glass reacts, and the list goes to its top
(#1884). While the sheet's list still rolls, the press is lost: the sheet is rendered in the feed's list, React Native
tells that list about the touch too, and while something scrolls the list takes the press.

## What Changes

- A touch in a sheet no longer reaches the list the sheet is rendered in, so that list cannot take the press.

## Non-goals

- The look and the size of the button. A tap beside it stays a miss: it is large enough and shows that it is touched.
- The tap on the status bar: it still scrolls the list to its top, also while the button closes the sheet.
- How closing glass sheets look (#1612) and the hidden button on the closed foldable (#1780).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `interface/native-headers`: a new requirement for a press while the list rolls.

## Impact

- `apps/native/src/ui/sheet/Sheet.tsx`: the changes, the reactors, the emoji and the rating guide, on both systems.
- JavaScript only: no new native build is needed.
- Client-breaking: nothing.
