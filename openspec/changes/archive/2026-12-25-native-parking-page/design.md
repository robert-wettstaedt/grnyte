# Design

## Context

`PlacePage` draws every kind of place from `Details`: `SheetHeader` with the name and the line of `facts`, then `PlaceBody`,
which for a parking spot holds the area it belongs to, the distance line and the action row. `facts` writes the
coordinates into the header, for want of a better place. Everything is read from the device's database, so the page works
offline.

## Decisions

### 1. The row

Both parts sit in `map/place/body/coordinates/`, since `body/` has no room for both. `CoordinatesRow` draws the coordinates
at 17 pt in tabular figures and the copy icon at the end, in the same box as `PlaceRow` (at least 48 high, 16 at the sides, a
pressed background). It takes `copied` and `onCopy`, so that a story can show both states. `PlaceCoordinates` gives it the
words and the copying, as `PlaceDistance` does for the distance line, and `PlacePage` hands it to `PlaceBody`, which draws it
below the actions. Only a parking spot with a position gets one. Large text wraps between the two halves and grows to 2.5
times at most, or a half would break too. The icon keeps its size and place.

The words stay `50.50000°N, 8.25000°E`. `coordinates` stays in `facts.ts` and is exported.

### 2. The header

`facts` answers an empty line for a parking spot, by its key and so already while it loads, and `SheetHeader` centres a lone
name already. The name is "Parking", so a fact
line "Parking", as `add-native-app` (decision 33) has it, would say it twice. This change amends that text.

### 3. Copying

`handoff/useCopy.ts` answers `{ copied, copy }`, like the web app's `createCopyButton`: `copied` holds for 1.5 seconds,
starts anew with each tap and ends with the row. The haptic plays in the press itself, by a new `copied` in
`feedback/haptics.ts` (Android's Confirm, a light impact on iOS). The check mark comes once the system has taken the text; if the
module throws, it stays away.

`expo-clipboard` writes the text. Checked before: React Native's own `Clipboard` is deprecated and will be removed; `@expo/ui` has none; selectable text would hide the copying behind a long press. #1475 needs the same
module.

Android shows its own "copied" panel (every version the app supports does), so there is no toast. On iOS, where the system
says nothing, VoiceOver is told "Coordinates copied" after every copy, also the second in a row.

### 4. What moves

| Change                      | Motion                                                                  |
| --------------------------- | ----------------------------------------------------------------------- |
| copy icon to check and back | cross-fade in 150 ms, as the distance line; at once with reduced motion |
| finger down on the row      | background at once, like every row                                      |
| row appears                 | none: it comes with the place                                           |

The icon's box has a fixed size, so nothing else moves.

### 5. Effort and deviation

Small effort; no deviation from the platforms' guidelines or Expo's API. The row is React Native's, like the rest of the
place's body. An Expo UI list row would bring a grouped background that no other row of the sheet has.

### 6. Subtract and test first

- To remove: the coordinates in `facts`. Nothing else in the touched files is unused.
- Tests, seen red first: the words of `coordinates` in both hemispheres and the empty fact line (`facts.test.ts`); `/parking` in the link
  file (`association.server.test.ts`). The timer and the clipboard have no runner in this package: stories and devices show
  them.

## Guidelines read

| Page                                                                                                    | What it says                                                                                                           | The design                                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [M3: Lists](https://m3.material.io/components/lists/guidelines)                                         | A row with one action is one tappable area; a trailing icon shows a status and is no button of its own; at least 48 dp | The whole row copies, and its icon says what happened. Differs: the icon also says beforehand what the tap does; standard style, not the segmented one, as every row of the sheet |
| [Android: Copy and paste](https://developer.android.com/develop/ui/views/touch-and-input/copy-paste)    | From Android 13 the system confirms a copy; no toast or snackbar beside it                                             | No toast. Differs: the check mark shows beside the system's panel, in place and silent                                                                                            |
| [HIG: Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback)                 | Keep confirmations for what matters; make feedback accessible                                                          | Nothing on iOS shows that a copy worked, so a small sign in the row does, and VoiceOver is told                                                                                   |
| [HIG: Playing haptics](https://developer.apple.com/design/human-interface-guidelines/playing-haptics)   | Short haptics that go with something visible                                                                           | One light impact beside the check mark                                                                                                                                            |
| [HIG: Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | Answer a tap on a row at once                                                                                          | Background on touch                                                                                                                                                               |

## Compared with the web app's page

- Same: the words, the place below the actions, copy icon to check mark for 1.5 seconds, "Copy coordinates".
- On purpose: the check mark in the text colour, since the tint has a contrast of 1.3 to 1 on the dark glass; no frame and no tinted pin, as no row of the sheet has them; the system's font with tabular figures, not a
  monospaced one; large text wraps instead of being cut; a haptic; the screen reader also hears the coordinates and that they were
  copied; the area is a row of the body, not a line of the header.
- Left to other issues: deleting (#1557), opening a web link (#1309).

## Risks

- `expo-clipboard` is not in builds made before this change: importing it there fails at the start. Development builds have
  to be rebuilt after the merge.
