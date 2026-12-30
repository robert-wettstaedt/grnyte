# Proposal

## Why

A press on a tab of the Android app shows nothing under the finger, and the open tab keeps its outlined icon (#1888). Material fills the icon, shows a ripple and lets the indicator grow.

## What Changes

- A press on a tab shows a ripple in the shape of its indicator, in the bar and in the rail.
- The open tab has a solid icon. In the Profile tab the disc behind the letter is solid.
- The iPhone's open tab gets the filled symbol too. Its bar only colored the outline.
- The indicator grows from its middle, and icon and label fade to their other look. With reduced motion they change at once.

## Capabilities

### Modified Capabilities

- `navigation/native-tabs`: the open tab's icon, the ripple and the change from one tab to the next.

## Non-goals

- Other icons or another order of the tabs.
- The press effects of rows and buttons.
- The letter on the iPhone's Profile tab, which stays as it is in both states.

## Impact

`TabItem`, `ProfileIcon`, the new `useRipple`, the iPhone's tab layout and three names of the shared icon list, whose filled drawings are new files. No native code changes. Until the next build holds the three drawings, an update over the air draws them as paths.
