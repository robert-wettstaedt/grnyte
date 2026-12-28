# Proposal

## Why

A block that is missing on the map, or drawn at the wrong spot, is noticed while standing in front of it. The native
app's block form (#1713) changes the name and the description only. The map picker it needs is there since #1655.

## What Changes

- The form at `/blocks/<id>/edit` shows the block's location on a small still map, and sets, moves and removes it,
  offline too. A location can be marked as a rough guess.
- "Use current location" sets the location in the form at once, where the still map shows it. "Choose on map" and "Adjust"
  open the picker as a full-screen page over the form, with its layers button and the map's credits. The form takes the
  spot only on Done.
- "Move on the map" in the "More" menu of an open block opens the same map straight away, and Done saves.
- A save that removes the location asks first.
- When someone else changed the location meanwhile, the form offers the choice between both, as it does for the name.
- An edit that leaves the location alone does not send it.

It reads the synced tables `blocks`, `geolocations` and `areas` from the device and writes through the existing mutator
`blocks.update`, which already takes a location. Nothing is client-breaking: no remote function, mutator, table or
address of the web app changes. New addresses exist in the
native app only: `location`, `layers` and `credits` below `/blocks/<id>/edit`, and `/blocks/<id>/location` with `/layers` and `/credits` below it.

## Capabilities

### Modified Capabilities

- `guidebook/native-block-form`: the form also changes the block's location, and the block's menu moves it.

## Non-goals

- Typing or pasting coordinates (#1731).
- Adding a block, and the location of areas and parking.
- Topos, photos and files.
- Asking at every save of a block without a location, as the web does. Only a save that removes one asks. Adding a block will ask too (#1292).
- Opening a refused edit again from its notice (#1475).
