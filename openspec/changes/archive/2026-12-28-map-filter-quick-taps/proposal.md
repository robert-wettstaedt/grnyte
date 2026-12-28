# Proposal

## Why

In the native app's map filter, two quick taps can leave only the second one chosen while the app is busy. Every tap
builds the whole new draft from the one that was drawn last, so a tap that comes before the next render drops the one
before it. "Apply" right after a tap hands over the older draft the same way. The field for a route's tags had this
fault and was fixed in #1649.

## What Changes

- A choice in the filter is handed over as a change of the latest draft, as a state's setter takes it. Tags, climbers,
  rating, ascents and the three switches all use it.
- "Apply" takes the latest draft as a whole. So far it did that only for the grade range.

Nothing here is client-breaking: no route, server call, mutator or synced table changes, and no native module. No new
text.

## Non-goals

- Any change to how the filter looks or moves.
- The name and the place of `selectable` and of `ClimberList`.
- The web's filter.

No spec changes: the filter already promises to keep what is chosen.

## Impact

`apps/native/src/map/explore/filter/` and `apps/native/src/app/map-filter/`. No reads or writes of data change.
