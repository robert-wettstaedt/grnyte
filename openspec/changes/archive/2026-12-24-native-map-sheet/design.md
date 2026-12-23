# Design

Decision 14 of `add-native-app` holds. This says how it is built and where it differs.

## 1. One history, three surfaces

The places opened are one list in the app's state: `{ id, key, view? }`, newest last (`map/place/history.ts`, pure, tested).
`PlaceStack` draws it. The sheet (a router `formSheet`) and the panel and card (plain views over the map) all hold one.

- iOS: a native stack (`ScreenStack` of `react-native-screens`), for the swipe back.
- Android: one page whose content changes, and remembers how far each place was scrolled. Material's sheet looks for the list
  it scrolls with only when it is laid out, so a second page inside it can neither be dragged nor scrolled.

Decision 14 had one router route per place. That stack exists only inside the sheet, so a turned phone would lose its history
and iOS would have to rebuild routes each time it closes and reopens the sheet. With the list outside, both keep everything.

## 2. Which surface, and when

`surfaceOf` (pure, tested) answers from the window alone:

- `'card'` below 480 dp of height, a phone held sideways: a narrow card at the leading side that goes down to its header. On iOS
  it floats, as Apple Maps' does; on Android it stands on the bottom edge, as Material's sheets do.
- `'sheet'` below 600 dp of width.
- `'panel'` otherwise.

An open place takes the tab bar's room on a phone, in the sheet and the card. Beside a panel the bar or rail stays.

The sheet is a route, `/explore/place`, pushed and taken out as `wanted` in `map/place/places.tsx` changes. On iOS it leaves
while another tab or a page of the Explore stack shows. `/explore/place?open=block-12` is a place's address. It adds the place
to the history. `/explore?place=` goes.

**One sheet at a time.** Layers, filter and the map's credits take the place's turn: its sheet leaves, theirs comes, and the
place returns at its height. iOS drops a sheet asked for while another still slides away, so after one the app closed the next
waits for the stack's `onFinishTransitioning` (`map/place/turn.ts`, pure, tested). One a finger took away is gone by the time the app hears of it.

## 3. The header

Drawn, not the system's title bar: a large title, the fact line under it and Close on the trailing side, as Apple Maps' own
place sheet. The router's title bar has no second line, and cuts a long name.

The lowest height is the header's own height, measured, not 20 % of the window: large text would be cut.
Layers and credits have the same header; a title alone stands level with Close. The filter keeps the system's title bar, with
Close leading because its actions stand on the trailing side, in the same title font. On iOS its Apply is a checkmark, as Save
in our forms: beside two long words the German title was cut. On a phone held sideways these sheets open at their upper height
only, on Android: half of that window holds hardly more than the title, though Material caps the first height at half.

On Android the handle is a button that steps through the heights, which Material asks for as the way without dragging.

## 4. The map

- What covers it follows the height the sheet rests at, and the panel's width. At full height the value of half stays.
  A change moves the credit and the layers button, never the camera.
- Opening from a list, the parent row or an address frames the place. A tap on the map only keeps it in view.
- Leaving a place for another stores the camera in its history entry. Back restores it as the reader's own.
- The tab bar, the search row, the credit and the layers button make room with the app's own spring, from the moment the sheet
  sets off (`transitionStart`). Started with the tap, they froze halfway while the phone built the sheet. They return once the
  closed sheet's route has left.
- A marker layer changes its filter only where it draws the open place: 30 property updates for an opening instead of 150, and
  on the phone 37 to 44 ms of the main thread instead of 125 to 133.
- An empty tap lowers the sheet or card to its header. Beside a panel, or at the lowest height, it does nothing.
- A turned phone brings the marked place out from under the new surface, unless the reader had moved away from it. Turned while lowered
  and raised afterwards, the sheet can cover half the marker: a change of height never moves the map.
- The search row starts beside a panel, not over it.

## 5. The body

`PlaceBody` reads one place and what it holds from the local database, by indexed columns. It is one scrolling component for
both surfaces: on Android with `nestedScrollEnabled` and one point more than the view, or a list stays stuck at its end.

## 6. Tablets, foldables and resized windows

The window decides, never the device: `surfaceOf` reads `windowSize` (`shell/windowSize.ts`) instead of its own numbers.

| Window                                      | An open place | Tab bar                                                                      |
| ------------------------------------------- | ------------- | ---------------------------------------------------------------------------- |
| under 600 wide, 480 high or more            | sheet         | leaves                                                                       |
| under 480 high                              | card          | leaves                                                                       |
| 600 to 839 wide (tablet upright, open fold) | panel         | Android: the bar stays, the panel ends above it. iPad: at the top, stays     |
| from 840 wide                               | panel         | Android: the rail stays, the panel starts beside it. iPad: at the top, stays |

- The panel has one height, so there is nothing to drag and no handle. A tap on the empty map does nothing.
- It starts below what stands at the top: the iPad's tab bar, and the search row while that shows a search or a filter.
- Layers, filter and credits do not take a panel's turn: it stays, and they come over the map as they do without a place. An
  iPad shows them as a window in the middle, Android as a sheet at the bottom of at most 640 dp.
- Between two surfaces (a turned tablet, a fold, a split screen) the place, the way back and the map's position are kept.
  A panel that becomes a sheet starts at half height.
- 600 to 839 is where Material recommends one pane, or two with little in them. The panel leaves 212 dp of map at 600. It
  stays, as decided in `add-native-app`; if that is too little on a device, the sheet up to 840 is the one number to change.

Android's system back belongs to the places only while one is open. A panel or card that has closed stays mounted, and would
otherwise keep the app from being left.

Android tablets are checked on the phone with a tablet's window size and density, the iPad in the simulator.

## Guidelines read

| Page                                                                                    | Differs                                                                                                                                                                        |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Apple, Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)   | Close stands on the trailing side, not the leading one (decided). A swipe down does not close it: it goes to the lowest height. "Display only one sheet at a time" is followed |
| [Material, Bottom sheets](https://m3.material.io/components/bottom-sheets/guidelines)   | No collapse icon at full height: the handle steps back. Held sideways, layers, filter and credits open above half                                                              |
| [Material, Bottom sheets, specs](https://m3.material.io/components/bottom-sheets/specs) | None                                                                                                                                                                           |
| [Material, Side sheets](https://m3.material.io/components/side-sheets/guidelines)       | On the leading side (decided), over the map instead of shrinking it, so the map is not laid out again                                                                          |

## Risks

- iOS may close a search field in use when a sheet is presented: `RNSScreenStack` dismisses a presented controller that is not
  its own.
- A form or the photo viewer over the sheet on iOS.
- `react-native-screens` lets a fling push an Android sheet off the screen in spite of `gestureEnabled: false`. Patched. The
  router passes that value for every Android screen, so the map's own sheets say `true` in `unstable_nativeProps`.
- It reads an Android sheet's heights only as it comes up. Patched: a standing one takes over new ones. Their
  number has to stay: with fewer it could rest at one that no longer exists, which stops the app. So the map's own sheets
  keep two sideways, both the same.
- iOS stretches a very low sheet to the bottom edge once its header is tall. The list stays hidden while it fills only
  that strip.
- With three heights it divides by zero when it dims the map behind an Android sheet flung to its lowest, and the map stays
  dark. Patched.
