# Native topo picture

## Why

The route page (#1333) opens with the route's topo, as the web app's does. The app can draw a topo only in its viewer, which fills the
screen and zooms. This is the first of six pull requests for that page, and the part of #1328 it needs.

## What Changes

- A component `TopoPicture` in `apps/native/src/topo/picture/`: a still topo with one line marked and the others dimmed. It is one button,
  called "Open topo", with the platform's expand icon in a corner, and calls back when pressed.
- Its box has the photo's shape, as wide as the page and at most 352 high, as on the web. An upright photo that would be higher makes the
  box narrower, and it stands in the middle. The box is reserved from the stored size, so nothing moves when the photo lands. Without a
  stored size it is 4:3 until the photo tells its shape.
- While the photo loads its ground pulses as every placeholder does. It is there from the first frame, without a placeholder's hold, and stays
  until the photo has covered it, so nothing jumps.
- Without the photo the lines are still drawn, on an empty ground, and a small label says why: offline, or not available. That needs the
  stored size, as on the web: without it only the label shows.

It draws with the viewer's own `TopoDrawing` and `drawingOf`, and loads through `MediaImage` at the 1024 step.

Checked before building by hand: `@expo/ui` has no image with a drawing over it on either platform, and `Image` of `expo-image` takes no
vector overlay. `LoadingImage` reserves a box by the photo's shape, but it has no maximum height and does not retry as `MediaImage` does.

## What moves

| Change                                      | Motion                                                                           |
| ------------------------------------------- | -------------------------------------------------------------------------------- |
| The photo arrives                           | Fades in over the pulsing ground, 300 ms, as in the viewer                       |
| The line is marked when the picture appears | Drawn from start to top once, over the dimmed others: `TopoDrawing`'s own motion |
| Another route's line is marked              | The old line fades out while the new one is drawn, also `TopoDrawing`'s          |
| Pressed                                     | iPhone dims it, Android shows its ripple                                         |
| The photo's shape arrives late              | None: only for a photo without a stored size, once, as it starts to appear       |
| The label for a missing photo               | None: it stands on its own ground once the photo has failed                      |

With reduced motion the line is there at once and the photo does not fade.

## Differences from the web

- The marked line is drawn once when the picture appears. The web shows it whole from the start.
- A round expand icon stands where the web has the words "Open topo": it covers less of the photo, and it is what both platforms use for
  something that opens larger. Screen readers still hear "Open topo".

## Capabilities

### New Capabilities

- `topo/native-picture`: the still topo that stands for a topo on a page of the app and leads to the viewer.

### Modified Capabilities

None.

## Non-goals

- Choosing the topo on which a route is drawn best, reading it from the device and opening the viewer: the page's own pull requests.
- Thumbnails in route rows, a block's strip and a sector's topos: the rest of #1328.
- "Draw on topo" for editors.

## Impact

`apps/native/src/topo/picture/`, one line of `apps/native/AGENTS.md`, and an option of `Placeholder` to show at once. No table, mutator, URL or message is new: `routes_openTopo`,
`topos_photoMissing` and `topos_photoOffline` exist.
