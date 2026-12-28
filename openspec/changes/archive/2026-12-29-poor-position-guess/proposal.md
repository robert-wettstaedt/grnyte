# Proposal

## Why

"Use current location" in the native block form marks the spot as a rough guess only when the phone shares an
approximate position. With exact access a position can still be a hundred metres off, between trees or in a gorge, and
the block then stands on the map as if its spot were exact.

## What Changes

- A position that may be off by more than 50 metres comes into the form with "I'm not sure about the exact spot" on, as
  an approximate one does. The member can switch it off again.
- One of 50 metres or less, or of unknown accuracy, comes in with the switch off, as today.

It changes `spotOf` in `apps/native/src/blocks/form/location/section/spot.ts`, which already decides the mark. The
accuracy comes with the position (`horizontalAccuracy` of `expo-location/next`), so nothing else is asked
of the phone. The app writes through the existing mutator `blocks.update`. Nothing is client-breaking: no table,
mutator, address or text changes.

No new motion: the switch appears together with the rest of the location's rows, already in its state.

## Capabilities

### Modified Capabilities

- `guidebook/native-block-form`: a poor position is marked as a rough guess too.

## Non-goals

- The web app's block form.
- Waiting longer for a better position, or showing the accuracy as a number.
- "Choose on map", "Adjust" and "Move on the map": there the member points at the spot.
- Both locations on the map in a conflict (#1771).
