# The marked route's buttons in the topo viewer

## Why

In the web app the row of the marked route opens and shows two buttons: "Show on map" and "Details". In the app the row
only changes its ground, so a topo is a dead end: no way on to the route or to the block's place on the map.

## What Changes

- The row of the marked route opens and shows "Show on map" and "Details". The other rows stay as they are, and the
  buttons go when the mark goes.
- "Show on map" closes the topo and opens its block on the map, at half height, so that the map shows.
- "Details" belongs to the route page (#1333). Until that is built it says so, like a route in the search's results.
- The list keeps the whole open row in view, buttons included. A row taller than the list, as at very large text, shows
  its top.
- At very large text the buttons stand below each other in the row's width, so that their labels wrap.

## What is used

- The buttons are `ActionButton` with `inline`: SwiftUI's bordered and prominent buttons, Material's outlined and filled
  ones. New is `neutral`, for one on a marked row. On iOS
  it has the text's colour, because the tint reaches 2.6:1 only. On Android it has the page's ground, because Material's
  outline does not show on the row in dark mode.
- `small` is new too, the size for a list's row, as on the web: SwiftUI's regular size (32 pt high in place of 50) and
  Material's extra small one (32 dp in place of 40, its touch area stays 48).
- The map is reached through `usePlacesOpen().open`, as from a list or a link.
- The motion is `useLayoutMotion`, the spring of every row that opens in place. `OpeningRow` itself does not fit: it opens
  for a note or photos, has an arrow, and is one label for a screen reader.
- No system component opens a row in place around buttons of its own. SwiftUI's `DisclosureGroup` brings its own arrow
  and state, and here the state is the mark in the photo. Material's lists open a whole page.

## Guidelines

| Page                                                                                                      | Where the design differs                                                                                            |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| [Apple, Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)                   | One prominent button in the row, as asked. In the regular size it is 32 pt high, below the 44 pt advised for touch. |
| [Apple, Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | Followed: the selected row stays highlighted. The page says nothing on buttons that a selection brings.             |
| [Material 3, Buttons](https://m3.material.io/components/buttons/guidelines)                               | Followed: filled for the main action, outlined beside it, as wide as the label.                                     |
| [Material 3, Lists](https://m3.material.io/components/lists/guidelines)                                   | A second action belongs at the row's end, as an icon button. Here two stand below with their names, as on the web.  |

## What moves

| State change                           | How it moves                                                                            |
| -------------------------------------- | --------------------------------------------------------------------------------------- |
| The buttons appear with the mark       | The row opens with the spring all rows share (0.4 s, no bounce) and the buttons fade in |
| The mark goes, or moves to another row | The buttons fade out while the row closes; the other row opens at the same time         |
| The rows below                         | Move with the same spring                                                               |
| The open row is partly out of view     | The list scrolls until all of it shows, animated as before                              |
| The row's ground                       | At once, as before                                                                      |
| A button is pressed                    | The system's own press                                                                  |
| The topo closes to the map             | The system's way back, then the place opens as from a link                              |
| Marked on arrival, by a link           | The row is open from the start                                                          |

With reduced motion each is there at once.

The buttons' own height arrives a frame late. Their place has the height from the start, so at the usual text size the
row opens in one movement and the list is never shorter for a moment. With larger text the rest follows a frame later.

## Non-goals

- "Log ascent" in the list: it belongs to the route page (#1333), as on the web.
- The route's tags in the open row, and which routes the person has climbed.
