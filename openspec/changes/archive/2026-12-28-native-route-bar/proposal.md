# The route page's bar in the tab bar's place

## Why

The bar with the previous and next route floated above the tab bar, so two bars stood on top of each other, and the upper one was the app's
own copy of the system's glass. Both platforms have a place for such a bar (#1338): iOS attaches it to the tab bar, and Material's floating
toolbar stands where the navigation bar would be.

## What Changes

- **iOS, tab bar at the bottom:** the bar is the tab bar's own accessory. Scrolling down shrinks both into one row, which leaves out the
  position. Only a page with this bar shrinks the tab bar; the feed and the map keep the full one.
- **iOS, a wide window** (iPad): the tab bar is at the top, so there is nothing to attach to. The bar floats at the bottom of the page as before.
- **Android, tab bar at the bottom:** it leaves while the route page is in front, and the toolbar stands in its place.
- **Android with the rail:** the rail stays, and the toolbar stands at the bottom of the page.
- A form or a page over the tabs changes nothing below it.

Checked before building by hand: `NativeTabs.BottomAccessory` and `minimizeBehavior` of Expo Router do the whole iOS part, the hiding by
`bottomAccessoryHidden` of react-native-screens, which Expo Router passes on. UIKit has no public answer to where it put the tab bar. It
moves to the top of an iPad's window between 633 and 653 pt (measured), so the bar floats from the app's own limit of 600 pt, in a window
that is not low. In between it floats above the tab bar. On the tab bar the ascent form's button has the text's color: the glass there cannot
be tinted, and over a photo the violet falls to 3.3:1. On Android the toolbar is Expo UI's, as before.

## What moves

| Change                                      | Motion                                                                                                                       |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| The accessory comes and goes (iOS)          | The system's own, together with the tab bar's change of width. It starts with the way back                                   |
| The tab bar shrinks and grows (iOS)         | The system's own; the position leaves with it                                                                                |
| The tab bar leaves and comes back (Android) | Over the bottom edge and back on the tab bar's spring, as for an open place                                                  |
| The toolbar comes (Android)                 | Fades in as before                                                                                                           |
| A step                                      | As before: the position rolls, in the small bar only the page moves                                                          |
| The window turns, or the iPad's tabs move   | None: the bar is at its new place with the new layout                                                                        |
| Reduced motion                              | iOS: the system's own. Android: the tab bar fades out and in where it is, for an open place too, and nothing travels (#1675) |

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `guidebook/native-route-page`: where the bar is.

## Non-goals

- The topo viewer, which covers the tabs, and the bar in the map's sheet: both keep the floating bar.
- The siblings bar on area, sector and block pages.
- Toasts, which stand over the bar as before.

## Impact

`apps/native/src/accessory/`, both tab layouts, the route page's bar.
