# Proposal

## Why

On Android the map's search field is empty after the app's language changes during a search. The list and the clear
button still follow the text typed before, so the field and what it searched disagree (#1525).

## What Changes

- The Android search field starts with the text that is searched, as part of its own state, instead of receiving it
  with a call after it appeared.
- `map/native-controls` says that a field created during a search shows the searched text.

Non-goals:

- iOS, whose field already gets the text back.
- Keeping the focus or the keyboard across the language change.
- Keeping a search across a restart of the activity: the search text is React state and starts empty then, so field
  and list agree.
- Any change to how the field looks.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `map/native-controls`: a new requirement that a search field created during a search shows the searched text.

## Impact

- `apps/native/src/map/explore/search/PillField.android.tsx`, used by the map's search row and by the search for first
  ascensionists in the filter. The second passes no start text and behaves as before.
