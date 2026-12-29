# Favorite on Android fades its color

## Why

On Android, Favorite changes its ground, icon and number within one frame when it is switched, while its corners take about a third of a second. Material 3
gives color a short fade of its own. The owner chose the full fade on 2026-12-29.

## What Changes

- On Android, the ground, the icon and the number of Favorite fade together in 150 ms, when it goes on and when it goes off.
- With animations switched off in the system they change at once, as today.

## Checked before building by hand

The Material pages were read for the issue, which quotes them, and the curve was read again for this plan.

| Page or library                                                                         | What it says, and where this differs                                                                                                                            |
| --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Material 3, Buttons](https://m3.material.io/components/buttons/guidelines)             | A toggle button changes from round to square when selected, and can change color and label. No difference.                                                      |
| [Material 3, Motion](https://m3.material.io/styles/motion/overview/how-it-works)        | Color and opacity take an "effects" spring without overshoot, small parts the fast one. No difference.                                                          |
| [Material 3, Motion specs](https://m3.material.io/styles/motion/overview/specs)         | "Fast effects" as a curve lasts about 150 ms. Used here as that curve.                                                                                          |
| [Material 3, Icon buttons](https://m3.material.io/components/icon-buttons/guidelines)   | The icon goes from outlined to filled. No timing given; it takes the color's.                                                                                   |
| Compose `ToggleButton`, also on its main branch                                         | Animates the shape and the border. The two colors are set directly.                                                                                             |
| `@expo/ui` 58.2.0 and 59.0.5, `ToggleButton`                                            | Passes the colors on. No option for a fade, so an update of the package does not help.                                                                          |
| `@expo/ui`, `background` with an `animationSpec`, and `graphicsLayer` with `animated()` | Never animate on Android: each modifier's values arrive wrapped (`Dynamic`), and the check for a map or a number in `ModifierRegistry.kt` is then always false. |
| `@expo/ui`, `AnimatedVisibility`                                                        | Fades, but cuts its content off at its own bounds, which are the button's fixed padding away from the edge. Does not fit for the ground.                        |
| React Native view in an `RNHostView` with a Reanimated transition                       | Blends a color inside Compose. In use for the grade (`GradeChip.android.tsx`).                                                                                  |

## What moves

| Change                                         | Motion                                                                                                                      |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Favorite goes on or off: ground                | Blends from one color to the other in 150 ms, without overshoot. Reduced motion: at once.                                   |
| Favorite goes on or off: icon, word and number | The old ones fade out while the new ones fade in, in the same 150 ms. Reduced motion: at once.                              |
| Pressed again halfway                          | Turns back from where it is.                                                                                                |
| Favorite goes on or off: corners               | As today: Material's toggle moves them.                                                                                     |
| The button gets wider or narrower              | At once, as today. The icon stands still, and the old number fades out where it stood.                                      |
| The number changes without a press             | At once, as today: somebody else saved it, and motion would draw the eye to it.                                             |
| The favorites arrive                           | The dimmed button turns full at once, as today. If it is saved, its color fades in, since that is the same change as above. |
| The button is pressed                          | As today: Material's ripple and pressed corners.                                                                            |

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `interface/native-actions`: how Favorite changes to its saved look and back.

## Non-goals

- iPhone and iPad, which blend already, the corners, the other buttons of the row and the look at rest.
- A fade for the button's width.
- A fix in `@expo/ui`.

## Impact

`apps/native/src/actions/tile/`, and its callers, which leave the number out where it is not known. Nothing changes on iOS. No table, mutator, URL, remote function or message is new or changed. JavaScript only, so no
new native build.
