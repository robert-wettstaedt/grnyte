# Native user row

## Why

The sheet of who reacted (#1576) lists people, and so will a region's member list (#1317). The app has no row for a person yet.

## What Changes

- A component `UserRow` in `apps/native/src/profile/`: the person's `Avatar` and name. Someone whose name the device has not got reads "Someone". A short text can stand at the end of the row, such as the emoji the person gave.

It is a plain row: 56 high as Material's list item of one line, the picture 40 wide, 12 between both, text of 17. It only reads, because a reaction
carries names and no ids. A tap that leads to the profile comes with the first list that knows the person.

Checked before building by hand: `ListItem` of `@expo/ui`. It takes an icon or a native view at its start, not the app's `Avatar`, and in a sheet of
React Native views each row would be a native host of its own.

Nothing in it changes while it shows, so there is no motion.

## Non-goals

- A role, a button or a menu in the row, and a tap on it.
- The sheet it stands in.
