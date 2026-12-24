# Proposal

## Why

The Profile tab shows the signed-in person's letter on both platforms, in two looks. iOS draws it on a filled,
translucent disc. Android draws it inside a thin outlined ring, which reads as a plain outline icon beside the other
tabs and not as the person.

## What Changes

- The Android Profile tab draws the letter on a filled disc in the tab's own colour at low opacity, with the letter
  in that colour, so it follows Material's palette and the selected state like the other tab icons.
- The outlined ring goes.

## Non-goals

- The iOS tab and its images are not touched.
- No photo avatar, and no change to the tab's label, the bar's shape or the icon before the name has synced.
- The uploader badge on media tiles keeps its look.

## Capabilities

### New Capabilities

- `navigation/native-tabs`: the look of the Profile tab's icon on Android. The rest of the capability is still
  planned in `add-native-app`.

### Modified Capabilities

None.

## Impact

- `apps/native/src/shell/ProfileIcon.tsx` and its stories.
- No route, table, remote function, mutator or synced shape changes. Nothing here is client-breaking.
