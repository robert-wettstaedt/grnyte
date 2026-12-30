# Proposal

## Why

When a save of an open edit form is refused because somebody else changed a field first, the native form shows both
versions of that field, but every other field still reads as it did when the form opened. The other person's new
description, tag or first ascensionist is missing. The next save keeps their work all the same, so nothing is lost, but the
form shows a place as it no longer is. The owner took it for a fault in the merge while testing a release build.

## What Changes

- After a conflict, once the server's copy is on the device, the open form takes over what the other person changed:
  - A field the person did not change shows the row's value.
  - Tags and first ascensionists show the row's list with the person's own additions and removals.
  - A field the person changed stays as it is, and a field with a choice keeps its choice.
- What the save replaces moves along, so the next save changes nothing that somebody else did.
- The values that change fade or roll as a field does when a version is chosen.
- A field that is being entered waits until that has ended: its page is open, its text has the focus, its sheet or Android's
  calendar is open, or the phone's position is on its way to it. The other fields do not wait for it.
- The rule for one form's values lives in `packages/shared`, so that the web app can use it in #1930.

It holds for the four forms built on `useEditForm`: area, block, route and ascent. Read from the device: `areas`, `blocks`,
`geolocations`, `routes` with its two lists, and `ascents`. Mutators, unchanged: `areas.update`, `blocks.update`,
`routes.update`, `ascents.update`. No URL, remote function, mutator or table changes, so nothing is client-breaking and open
web tabs are not affected.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `interface/native-forms`: an open edit form shows what others changed once a save of it was refused for a conflict.

## Impact

- `packages/shared/src/forms/`: one new module with the rule.
- `apps/native/src/forms/edit/`, and the fields that hold a text (`forms/fields/text/`, `page/`, `number/`, `tags/`,
  `firstAscensionists/`, `tapped/`): they learn to
  show a new value without a choice between two versions, and to say when they are being entered.
- The field lists of the area and block, route and ascent forms.

## Non-goals

- The web app (#1930).
- A choice between two versions for tags and first ascensionists: they stay merged.
- Taking over changes while nothing was refused.
- The look of a conflict, and scrolling to it (#1928).
- "Move on the map", which has one value.
