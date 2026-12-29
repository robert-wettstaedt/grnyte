# Proposal

## Why

On iOS a swipe back can take away one page of the place sheet while another place is opening. The app then drops the place
that was just opened instead of the one that was swiped away. The sheet and the map end on different places (#1822).

## What Changes

- The history of open places is told which page the system took away, and drops that one.
- A place that was opened in the meantime stays: its page comes in, and the map marks it.

It concerns the sheet, the card and the panel on iOS, which share the system's stack.

## Non-goals

- Android. It shows one page and has no swipe that takes a page away.
- Any change to an ordinary swipe back, to the close button or to VoiceOver's escape gesture.
- The look or the motion of the sheet.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `guidebook/native-screens`: a new requirement, that the sheet and the map show the same place after a swipe back.

## Impact

- `apps/native/src/map/place/`: `history.ts` and its test, `places.tsx`, `PlaceStack.tsx` and `body/PlacePage.tsx`. No entity
  module, route, table, text or address changes, and nothing in `apps/web`.
- JavaScript only: no new native build is needed.
- Client-breaking: nothing.
