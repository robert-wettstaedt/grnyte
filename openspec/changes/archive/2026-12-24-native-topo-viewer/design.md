# Design

## Context

- The path model is shared (`@grnyte/shared/topo/path`): `buildLine` answers the line, the bracket, the start holds, the
  top and the anchor of the number, in the image's own coordinates.
- The photo viewer has the zoom (`media/viewer/page/ZoomView.tsx`, rules in `zoom.ts`).
- `topos`, `topo_routes`, `routes`, `files` and `ascents` are on the device.
- The map has a header for sheets (`map/sheet/SheetHeader.tsx`) and a handle (`map/place/sheet/SheetHandle.tsx`).

## Decisions

### 1. Drawing and gestures are apart

`topo/drawing/TopoDrawing` draws the photo (`MediaImage`) and one `Svg` over it whose `viewBox` is the image's stored size,
as `Topo.svelte` does. It takes no touch. Widths that the web app holds still with `non-scaling-stroke` are divided by the
size the photo is drawn at. The rules are plain: `draw.ts` joins shared start holds and answers every stroke.

Marking draws no line again. All lines sit in one group that is dimmed as a whole, and the marked line is painted once
more over it (`MarkedLine`), drawn from its start to its top in under half a second, or at once with reduced motion. So
a press costs one changed number and one line, and a second one for a moment where a marked line leaves, however many
the topo has.

Colours are the shared grade colours. The dark casing under a line is the drawing's own colour, as the photo viewer's
black is: it lies on a photo, not on a themed surface.

### 2. A tap is found by distance, not by an SVG touch

Gesture Handler 3 makes `GestureDetector` a host view, which disrupts touches inside an SVG. `ZoomView` already has the
tap; it now answers where in the content it landed, and `topo/drawing/hit.ts` finds the line: a start hold first (it steps
through its lines), then the nearest line or number within 22 dp on the screen. Plain, tested, and the same at every zoom.

A screen reader marks a line through its row in the list. The photo is one image with the web app's label.

### 3. The sheet is drawn by the app

Checked in the order the issue gives:

- The system form sheet (react-native-screens 4.31) reports the height it comes to rest at and nothing while it is dragged.
- `@expo/ui`'s sheet on Android is modal, with a scrim. On iOS it can stand without one at chosen heights
  (`presentationDetents`, `presentationBackgroundInteraction`), but that reports
  only the height it comes to rest at, and a view's frame (`onGeometryChange`) reaches JS, not the UI thread.

So `ui/sheet/DetailsSheet` is a view moved by a gesture-handler pan and a Reanimated spring. Its height is a shared value,
which `ui/sheet/SheetOver` reads to move and scale what stands above, on the UI thread.

- Four heights: the strip around its handle alone, about a third of the window, six tenths of it, and full below the
  page's header. It opens at the second, as the web page opens its sheet low. The sheet has no header of its own: the title stands in
  the page's.
- Dragged by the strip around its handle, 48 dp high. The list below scrolls on its own. A let-go sheet goes to the height nearest to where
  its speed would carry it, and at most one height past the one it was let go at (`ui/sheet/heights.ts`): a throw from
  the top does not end at the bottom. It keeps the finger's speed, and resists past its ends.
- The handle is a button that steps through the heights, on both systems.
- Never dragged away, and without a button that closes it: a Close in the sheet reads as closing the sheet, not the
  page. The page's header has the way back.
- A bar that floats under the picture, as the topo switcher does, gets room of its own: the picture ends above it. Beside
  a panel too: the bar stands under the picture there, never over the rows.
- The photo is laid out once, in the room above the lowest sheet. At every other height it is moved and scaled from that
  layout on the UI thread, so no layout lags behind the sheet and flickers. The zoom gets the part that shows as its
  limits (`ZoomView`'s `frame`), so every edge can be brought clear. At full height the photo keeps the tall height's room.
- Enlarged, the photo is not cut off at its room: it shows behind the page's header, which has the photo viewer's fade,
  and through the sheet or panel, whose ground is the surface at 85 percent (`ui/sheet/SheetGround.tsx`). Glass turns
  grey-violet over the black page.
- In a window that is not `sheet` (`map/place/surface.ts`), the list is a panel on the leading side, 380 dp wide, or
  340 dp on a phone held sideways. Nothing is dragged there.
- Where a panel would stand, the photo's shape decides (`ui/sheet/layout.ts`): if the photo shows larger above a sheet
  at its middle height than beside the panel, it gets the sheet. A landscape photo on an upright tablet does. A phone
  held sideways keeps its panel: the window is too low for a sheet.

### 4. Data

One query for the page (`topo/data/topoQuery.ts`): the block's topos in their order, each with its file and its lines,
a line with its route's name and grade. Lines of deleted routes and empty paths are left out, as `toTopoViews` does.
Routes are numbered by `orderRoutesByTopo` over this one topo.

### 5. The page

`app/blocks/[id]/topos/[topoId].tsx`, a page of the root stack. Its header is the system's, transparent over the black
page: the system's back button, and the title as the photo viewer draws its own (`media/viewer/bar/BarTitle`), the
block's name over which of its topos this is, or the name alone for a block's only topo. It stays in view: a tap on the topo marks a line, so it cannot also hide
the header. Another topo of the block replaces the
route's parameter, so Back leaves the viewer in one step. `?route=<id>` marks that route's line on arrival.

A route row: number on its grade colour, name, grade, and a hairline above every row but the first, from where the
names start. A tap marks the line. No link to the route yet.

### 6. What moves

Every change the person can see, and how it moves. With the system's reduced motion on, the springs and timings below
end at once; the photo's own fade-in is the image view's and stays.

| Change                                         | Motion                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The sheet's height, dragged                    | Follows the finger, with less and less give past either end. Let go, it springs to a height without bounce (350 ms), carrying the finger's speed.                                                                                                                                                                                                                                                                      |
| The sheet's height, by its handle              | The same spring.                                                                                                                                                                                                                                                                                                                                                                                                       |
| The photo above the sheet                      | Moved and scaled with the sheet in the same frame. Between the tall and the full height it fades out with it.                                                                                                                                                                                                                                                                                                          |
| The bar to the other topos                     | Rides up with the sheet. As the sheet starts for its full height the bar goes in place and forms again on the way back: on iOS the glass by its own effect over 250 ms while its content fades, since glass breaks under an opacity; on Android a fade. Its count rolls up to a higher number and down to a lower one. Beside a panel it stands under the photo too, never over the rows. At once with reduced motion. |
| The list at the sheet's lowest height          | Fades with the last 24 dp of the way.                                                                                                                                                                                                                                                                                                                                                                                  |
| A line is marked                               | The marked line draws from its start to its top in 420 ms, easing out; its top marker appears as the line arrives. The other lines dim over 150 ms.                                                                                                                                                                                                                                                                    |
| Another line is marked, or none                | The line that was marked fades out over 150 ms while the next one draws; with none marked the others come back over 150 ms.                                                                                                                                                                                                                                                                                            |
| A route's row is marked                        | Its ground changes at once, as a selected row does on both systems. A press shows Android's ripple or iOS's press colour.                                                                                                                                                                                                                                                                                              |
| The marked row is out of view                  | The list scrolls to it, animated.                                                                                                                                                                                                                                                                                                                                                                                      |
| Zoom by pinch and pan                          | Follows the fingers. Let go past an edge it springs back; a throw glides on and slows.                                                                                                                                                                                                                                                                                                                                 |
| Zoom by double tap                             | A spring to 2x, 4x and back to fit, without bounce.                                                                                                                                                                                                                                                                                                                                                                    |
| An enlarged photo as the sheet is let go       | Put back inside its edges at once, where the new room leaves it outside.                                                                                                                                                                                                                                                                                                                                               |
| The finer drawing and the original photo       | Swapped in at once when enlarged: the same picture, sharper.                                                                                                                                                                                                                                                                                                                                                           |
| The photo arrives                              | The larger version fades in over the small one in 300 ms.                                                                                                                                                                                                                                                                                                                                                              |
| The routes arrive                              | At once, in place of the row placeholders.                                                                                                                                                                                                                                                                                                                                                                             |
| The title arrives, or "Topo not found"         | At once, in the system's header.                                                                                                                                                                                                                                                                                                                                                                                       |
| Another topo of the block                      | On the same screen: the header, the sheet and the bar stay, and the photo, lines and list fade in over 200 ms. No direction, so other pages with the bar can do the same. At once with reduced motion. Back leaves the viewer and never walks topos.                                                                                                                                                                   |
| Sheet or panel after the window changes shape  | At once, with the system's own rotation.                                                                                                                                                                                                                                                                                                                                                                               |
| Sheet or panel once the photo's shape is known | At once: the first choice is by the window alone, and an upright tablet swaps from the panel to the sheet as the topo is read.                                                                                                                                                                                                                                                                                         |
| Line widths after the sheet settles (upright)  | One step back to their width. Listed under Risks.                                                                                                                                                                                                                                                                                                                                                                      |

## What is compared with the web page

| Web                                           | App                                                                 |
| --------------------------------------------- | ------------------------------------------------------------------- |
| Title "Topo 2 / 5", breadcrumb below          | The block's name; which topo it is below, for several (decision 14) |
| Edit topos button for editors                 | Left out: the editor is not built                                   |
| Report button                                 | Left out: reports are not built                                     |
| Row: thumbnail, name, grade, ascent, map link | Number, name, grade; no ascent status and no links yet              |
| Arrow keys walk the list                      | None: no keyboard                                                   |
| Prev and next in the panel                    | The sibling bar                                                     |
| Lines without the photo when it fails         | Same                                                                |

## Guidelines read

| Page                                                                                                | Where the design differs                                                                                                                                                                                                                                        |
| --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Apple, Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)               | A nonmodal sheet with a grabber that can be tapped: followed. Not swiped away. No title in the sheet: the page's toolbar holds it ([Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)). A scroll of the list does not raise it. |
| [Material 3, Bottom sheets, overview](https://m3.material.io/components/bottom-sheets/overview)     | Standard variant, 28 dp top corners, handle with a 48 dp target: followed.                                                                                                                                                                                      |
| [Material 3, Bottom sheets, specs](https://m3.material.io/components/bottom-sheets/specs)           | At most 640 dp wide and centred. A side panel, which the guidelines offer for large windows, where the photo shows larger beside it.                                                                                                                            |
| [Material 3, Bottom sheets, guidelines](https://m3.material.io/components/bottom-sheets/guidelines) | The handle steps through the heights without a drag: followed. It does not close the sheet: nothing does, the page's back button leaves.                                                                                                                        |

The native controls that did not fit: the router's form sheet and `@expo/ui`'s `BottomSheet`, for the reasons in decision 3.

## Risks

- The photo is laid out once, for the lowest sheet, and drawn smaller as the sheet comes up. A finger's way, its reach
  and the line widths are corrected by that scale (`shrunk`), at the height the sheet rests at.
- The stage fades out between the tall and the full height: the sheet's ground is not solid.
- Whether the web app's lines keep their width while zoomed is read off the PWA and matched.
