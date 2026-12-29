# Buttons of places and routes with words

## Why

A place and a route show their actions as one button with a word and up to four round icons. Icons alone are often misread
([NN/g](https://www.nngroup.com/articles/icon-usability/)), and the row looks less calm than the one in Apple's Maps, which the owner took as the model.

## What Changes

- **iPhone and iPad:** equal tiles with the icon above the word: Directions (filled), Map, Favorite with its count, More.
- **Android:** the first action (Directions where there is one) and Map are buttons with icon and word. Favorite with its count and More stay icon buttons.
- **Share moves into the More menu**, as its first entry. Where the role allows no other entry, Share stays a button in the row and there is no More. A
  parking spot has no More menu today and gets none here, so Share is always a button there.
- The visible word for "Show on map" is "Map", and the screen reader says the same word.
- The headers stay as they are: a More button there would take about a fifth of the room for the name.

The owner chose both looks on 2026-12-28 from sketches, after a comparison with other map and climbing apps. The issue had left the More menu's entries
out of scope; the owner agreed to move Share there.

## Checked before building by hand

| Page or library                                                                                   | What it says, and where this differs                                                                                                                                                         |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [HIG, Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)             | Buttons in a group have the same size, style marks the preferred one, at least 44 by 44 pt. No difference. An icon above a word is not mentioned; Apple's Maps does it.                      |
| [Material 3, Buttons](https://m3.material.io/components/buttons/guidelines)                       | The icon stands before the label, never above it; low-priority actions go to icon buttons or a menu; a label is never cut or wrapped. No difference.                                         |
| [Compose, button group](https://developer.android.com/develop/ui/compose/components/button-group) | What does not fit on the line goes into an overflow menu. No difference: More holds Share.                                                                                                   |
| `@expo/ui` SwiftUI                                                                                | `Button` and `Menu` with a label of our own. `buttonStyle('bordered')` lays a label out in a row and takes one tint for ground and text, so the tile's ground is a modifier, as it is today. |
| `@expo/ui` SwiftUI `ControlGroup`                                                                 | Draws its buttons joined, without a filled main one. Does not fit.                                                                                                                           |
| `@expo/ui` SwiftUI `ShareLink`                                                                    | Works in a menu on iOS only. The app already has one way to share for both platforms (`shareLink`).                                                                                          |
| `@expo/ui` Jetpack Compose                                                                        | `Button`, `ToggleButton` and `DropdownMenuPopup`, in use already.                                                                                                                            |

## What moves

| Change                                  | Motion                                                                                                                         |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Favorite goes on or off, iPhone         | The icon changes with the system's replace effect, and ground and ink blend with it. With reduced motion only the blend stays. |
| Favorite goes on or off, Android        | As today: Material's toggle moves its corners. The color changes at once, because Expo UI does not animate it.                 |
| The count changes, iPhone               | The digits roll (`numericText`), as in the forms' grade. With reduced motion they fade.                                        |
| The count changes, Android              | At once, as today: it sits in a button that gets wider with it.                                                                |
| A button is pressed                     | The system's own: dimmed on iPhone, a ripple on Android.                                                                       |
| The menu opens and closes               | The system's own.                                                                                                              |
| The sheet goes from glass to solid      | The tiles' ground changes at once and together with the rows, as decided for them (#1759).                                     |
| The favorites arrive                    | The dimmed tile turns full at once: it takes a moment after opening, and motion would draw the eye to nothing.                 |
| The row breaks for large text or a turn | At once, with the system's own turn of the screen.                                                                             |

## Capabilities

### New Capabilities

- `interface/native-actions`: which actions a place and a route offer in their row, how they read, and what is in the More menu.

### Modified Capabilities

None in `openspec/specs/`. Three requirements of the open change `add-native-app` name the old row and are corrected there: "Actions sit in four
fixed places" (`interface/screen-building-blocks`), "Each overlay is the nearest operating-system primitive" (`interface/native-look`) and "Save, share, directions and show
on map work on every screen that has them" (`guidebook/native-screens`).

## Non-goals

- New actions, other entries of the More menu, and who sees them. A menu for parking (deleting it) comes with the work on parking.
- Buttons in a header, a floating bar, and a row that scrolls sideways.
- The web app.

## Impact

`apps/native/src/actions/` and its two callers, the route page and the place body. No table, mutator, URL, remote function or message is new or changed.
