# Native place sheet, rows and ground that change while it is pulled

## Why

On iOS 26 and later the system draws the sheet of a place as glass at half height and solid at full height. It changes over in the
middle of a pull. The app changes the ground and the cards only once the sheet rests. So for a part of the pull the cards are grey on
white, and at the top both colors swap.

## What Changes

- On Apple's glass the grey ground and the cards change where the system turns the glass solid, on the way up and on the way down.
- The app learns the height of the sheet during the pull from `onLayout` of the sheet's page. It used to know only where it rests.
- The cards no longer fade from one color to the other (`useRowGround`).
- `turnsSolid` (new, `map/place/surface.ts`) says from which height iOS draws the sheet solid.

## Measured

On an iPhone simulator with iOS 27.3, 874 points high, in light and dark mode:

| What                                   | Result                                                                                                                                      |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Apple's Maps, a slow pull              | Ground and card change together, where the glass turns solid, in both directions. The card changes in one frame, the ground fades in 0.3 s. |
| The height our sheet reports           | A new value with each step of the finger. After a flick the last value comes at once, as the sheet starts to settle.                        |
| Where our glass turns solid            | Between 610 and 615 points, the same up and down. Midway between half (423) and full (812), a little below. `turnsSolid` says 609.          |
| Apple's named colors (`PlatformColor`) | None of them follows the glass by itself.                                                                                                   |
| Map filter, map layers                 | Expo UI's lists already have this tint from the system. Nothing to do.                                                                      |
| Search results                         | Rows without a card, on the system's own ground. Nothing to do.                                                                             |

## Checked before building by hand

- react-native-screens 4.31 and Expo Router 58: `sheetDetentChange` tells where the sheet rests, and nothing tells its material. The
  page's own layout follows the sheet, so `onLayout` is enough and no native code is needed.
- [HIG, Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets): a sheet's glass turns opaque as it grows. This
  follows it; there is no difference from the guidelines or from what Expo UI offers.

## What moves

| Change                                          | Motion                                                                                          |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| The sheet is pulled past the height, up or down | The ground fades over 0.2 s, with the system's own change. The cards change at once, as in Maps |
| The sheet is flicked, or the app moves it       | The same, as the sheet starts to settle                                                         |

The cards used to fade too. Halfway from a thin dark tint to solid white a card is darker than both: a grey flash for 0.1 s, plain to
see once the ground turns light at the same time. With reduced motion the ground still fades: nothing moves.

Pulled up from its lowest height, iOS lights up the whole sheet until the finger rests, for about 0.45 s: every color on it is 9 levels
lighter, those of opaque pictures too. White cards stand out less from the ground then. It comes with
the standard sheet, and Apple's Maps does not show it. Nothing here changes it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `guidebook/native-place-rows`: when the rows and their ground change color.

## Non-goals

- Android, which has no glass, and iOS before 26.
- The panel beside the map and the card on a phone held sideways: always glass.
- The size and content of the rows, and the colors themselves.
- #1612, which looks again once the new sheets of react-native-screens are in.

## Impact

`apps/native/src/app/(tabs)/explore/place.tsx`, `map/place/` and `ui/kind/`. No table, mutator, message or URL.
