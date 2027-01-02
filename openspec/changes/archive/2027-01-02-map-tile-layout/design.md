# Design

## Measured

Android phone, release build, region of about 1,500 located blocks, z11, no recording. `ready` is the hand-over, `laid` the
first answer of the map that it draws the new data (`fading/laidOut.tsx`). Milliseconds from `ready` to `laid`, for filter,
reset, second filter, second reset; one line per run.

| variant                                      | filter | reset | filter | reset |
| -------------------------------------------- | ------ | ----- | ------ | ----- |
| today                                        | 802    | 629   | 590    | 627   |
| today                                        | 713    | 693   | 733    | 668   |
| today                                        | 795    | 669   | 636    | 630   |
| steady filters, pictures not laid out again  | 684    | 662   | 574    | 610   |
| the same                                     | 662    | 696   | 650    | 596   |
| the same                                     | 669    | 657   | 557    | 645   |
| the same, coordinates with 6 digits          | 710    | 602   | 584    | 623   |
| the same, and names in a source of their own | 783    | 711   | 609    | 701   |
| no names that give way                       | 921    | 653   | 596    | 538   |
| **places in view first**, margin 100 points  | 268    | 374   | 227    | 298   |
| the same with steady filters                 | 380    | 315   | 267    | 262   |
| the same with 6 digits and names apart       | 144    | 147   | 274    | 154   |
| in view first, steady filters, margin 300    | 620    | 468   | 477    | 441   |
| in view first, steady filters, margin 500    | 804    | 654   | 613    | 580   |

"Steady filters": the layers that draw for good keep one filter during a fade. "Pictures not laid out again": the
`symbol-spacing` that makes the map lay tiles out again once pictures arrive stays the same. Not one of these is in the app.

Single runs differ by up to 150 ms, and one run of "in view first" had 601 for the first filter. In all
rows of "in view first" the names that always show were cut to the view too, which D1 does not do: about 0.24 MB more.

A profile of the threads says why. After `ready` all four workers lay the **old** data out, because filters changed. Beside
them one thread per source reads the JSON text (1.6 MB of outlines, 0.7 MB of points) and cuts it into tiles, for 200 to
300 ms. Then the workers lay out the new data. MapLibre 13.6.1 has no call that takes only what changed: `GeoJsonSource` has
`setGeoJson` and `setUri`, and `RenderGeoJSONSource::update` lays every tile out again after each.

**Goal:** the markers in view start to change at least a quarter sooner at z11 than today, press to `laid`, for each of the
four steps, as the middle of three runs each on the same phone. At z6 no step gets slower by more than 50 ms.

### After

Same phone and region, before and after in one session, one line per step. Milliseconds from the press until the map draws the
new data (`laid`), three runs each and the middle one. "Asked every 25 ms" is what is built.

| zoom | step          | before           | middle | in view first    | middle | the same, asked every 25 ms | middle | sooner |
| ---- | ------------- | ---------------- | ------ | ---------------- | ------ | --------------------------- | ------ | ------ |
| z11  | first filter  | 1871, 1722, 1646 | 1722   | 1138, 1045, 1080 | 1080   | 1094, 1103, 1072            | 1094   | 36 %   |
| z11  | reset         | 1971, 1436, 1418 | 1436   | 878, 798, 1111   | 878    | 857, 826, 840               | 840    | 42 %   |
| z11  | second filter | 1519, 1371, 1407 | 1407   | 863, 1209, 1161  | 1161   | 1000, 1169, 918             | 1000   | 29 %   |
| z11  | second reset  | 1350, 1367, 1424 | 1367   | 865, 964, 942    | 942    | 1055, 864, 858              | 864    | 37 %   |
| z6   | first filter  | 1331, 1262, 1263 | 1263   | 1258, 1234, 1229 | 1234   | 1232, 1209, 1291            | 1232   | 2 %    |
| z6   | reset         | 1113, 1015, 1110 | 1110   | 1190, 1071, 1116 | 1116   | 1049, 1058, 1072            | 1058   | 5 %    |
| z6   | second filter | 1125, 1124, 1113 | 1124   | 1071, 1120, 1049 | 1071   | 1014, 1062, 1018            | 1018   | 9 %    |
| z6   | second reset  | 1107, 1226, 1133 | 1133   | 1106, 1124, 1055 | 1106   | 1100, 1049, 1129            | 1100   | 3 %    |

- The map's own part at z11 goes from 654 to 774 ms (591 for the second filter) to 189 to 306 ms. Asking every 25 ms takes about 30 ms off the time from
  `ready` to the first frame of the fade (342 to 310 ms on average at z11, 370 to 344 ms at z6), so it stays.
- The second filter is the weakest step: its runs reach from 863 to 1209 ms, and "in view first" alone missed the goal there.
- The whole region is laid out 0.27 to 0.66 s after the fade's end, about a second after the first change.
- The save of an area's name (#1665), six saves in the same build: the answer is read 0.16 to 0.43 s after it was sent, and the JavaScript
  thread is never blocked for longer than 0.46 s at a time. This change makes no difference there.

### What was checked where

- Android phone, release build: filter and reset in place, a move that starts before the markers change, and a move right after a reset.
- iPhone simulator, development build: the same with zooming out and in during the change, two searches sent one after the other, opening a
  place during the change, and a filter and a reset in dark mode with reduced motion.
- No outdated marker in any of them. In the worst case, a zoom out during the change, one place from beyond the margin came about 0.3 s after the others.
- Not checked on Android: search, opening a place, dark mode and reduced motion. The code is the same on both systems. How often a name at
  the edge shows only during a fade was not counted.
- A filter in a view without any marker, followed by a move, shows outlines up to about 0.6 s before their markers. Such a set starts at `done` and gets
  every place at once, as before this change. This was read in the code, not compared in a recording of the old build.

## Look

One visible change: when the reader moves the map further than the margin within about a
second after the markers changed, markers and outlines there are missing until the whole region is laid out. Effort small, deviation
none: no control and no look changes.

**Pick:** a margin of 100 points, the option for an owner who is away: small effort, no deviation. The owner can still
change it before the merge, so the margin stays the one constant it is today (`SIGHT_MARGIN` in `camera/view.ts`, which also
orders the pictures), and the pull request
says what it costs.

The web app draws from its own memory in the frame that needs it, and paints 160 pixels beyond the screen. Nothing is missing
there after a filter, but the whole map waits for the new painting. The native map cannot do that: MapLibre prepares tiles
in the background. The difference is on purpose.

| page                                                                                          | says                                                         | here                                                      |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------- |
| [HIG, Loading](https://developer.apple.com/design/human-interface-guidelines/loading)         | show something as soon as possible, and the rest as it comes | followed: the view comes first                            |
| [HIG, Maps](https://developer.apple.com/design/human-interface-guidelines/maps)               | nothing on places that are not there yet                     |                                                           |
| [Material, Loading indicator](https://m3.material.io/components/loading-indicator/guidelines) | an indicator between 200 ms and 5 s, in the empty space      | not followed here: the sign that the map is busy is #1882 |
| [NN/g, Response times](https://www.nngroup.com/articles/response-times-3-important-limits/)   | up to 1 s keeps the flow of thought, longer needs a sign     | followed: about a second, and only after a move           |

Alternatives: a margin of 300 points saves about a quarter of the map's part in place of more than half, and 500 points
saves nothing at z11. A second set of layers for the places out of view would keep the old ones there, and doubles about
160 layers for good.

| state                                            | motion                                                   |
| ------------------------------------------------ | -------------------------------------------------------- |
| a marker or outline in view comes, goes, changes | fades for 200 ms, as today, but sooner                   |
| a marker or outline beyond the margin            | gone with the new tiles, back at once with the next ones |
| reduced motion                                   | as today                                                 |

## Options checked before building by hand

- MapLibre's `setFeatureState` reaches paint values only, one call per feature. A marker's opacity follows the zoom in
  quarter levels, which MapLibre samples at whole zooms once a value comes from a feature (`onZoom` in `layout/bands.ts`).
- Clusters or a tile source: another look, or a server.
- `synchronousUpdate` of the source: lays out on the render thread and would stop the map. The library does not pass it on.

## Decisions

### D1: Outlines and points carry the places in view only while they wait and fade

`begin` (`fading/stages.ts`) already gets the box that decides what fades. It keeps it in `Fading.box`. `MarkerLayers` draws
`inSight(fading)`: the places that `isSeen` (`places/seen.ts`) finds in that box while `isWaiting`, and all of them at `done`. The
sources `hulls` and `points` are built from it. A source whose data marks what fades is written again at `done` today already, to take
the marks out; that write now also brings the rest of the region. One without marks is not, above all the outlines after a
filter that only changes counts. It now gets a second write and layout after the fade, when nobody waits for it. That is the
price of the change, and the check looks for a stutter there.

- The names that always show (the source `sure`) keep every place, as today. They can stand beside their marker and reach into
  the view from beyond the margin, and would go and come back with each change. That source is written once per set.
- The plan of the layers, the names' places (`layout`) and `onDrawn` keep using every place, so no layer comes or goes for it.
- No box (not framed yet, or moving by itself): every place, as today.
- Nothing in view changes: the set starts at `done` and hands over everything at once, as today.
- A set that takes the place of a waiting one brings its own box. One in which nothing in view changed while a fade runs
  keeps the box of that fade.

The same box decides what fades and what is handed over, so no marker or outline that fades can be missing. One rare
exception: a fade that goes on keeps its box, so when the reader has moved on and only an outline changes there before the fade ends, that
outline is missing until `done`. A set
that follows one still fading counts only what that one handed over as drawn, so nothing fades out that never showed. In the time after
`done` until the whole region is laid out, a marker beyond the margin can still fade out without having shown first. The box also stays when the app itself moves the
camera during the wait or the fade (a search sent right after typing, "Show on map"): its target can then come as late as after a move by hand.
Beyond the margin the outlines and the markers are laid out separately after `done`, so an outline can show there before its marker.

### D2: The wait asks more often only if that shows

From `laid` to the first frame of the fade there are the question every 50 ms, a commit and a paint change. With D1 that is a
larger part of the wait. `LAYOUT.every` goes to 25 ms only if three runs show at least 20 ms less.

### Not built

- **One filter for the layers that draw for good**, so that a fade changes none and the old data is not laid out again. It
  shows no gain on top of D1 (the row "the same with steady filters").
- **Names that give way in a source of their own, less data in each source.** One run with both was about 120 ms faster than D1
  alone. It adds a source that the wait has to ask about too (`SOURCES` in `fading/laidOut.tsx`). If D1 misses the goal, the
  plan is opened again for it. If not, the number stays on #2018.

## Data

No read, write, mutator or schema changes. The map's rows are synced streams, as before.

## Risks

- **The reader zooms out right after a filter.** The same gap as with a move. The spec names both.
- **A name without its marker.** A name that always shows stands alone beyond the margin until its marker is back.
- **A long name at the edge.** A name that gives way hangs centred below its marker and goes with it. Only one wider than
  twice the margin reaches into the view from beyond it, and only its end would go and come back.
  One whose stronger neighbour beyond the margin is missing can show during the fade and give way again at `done`.
- **Names blink when the whole region follows.** MapLibre keeps the opacity of a name that it finds again at its place. Checked in a recording on both systems.
- **Another order of work on iOS.** The same code runs there. The simulator shows that nothing is missing, only a phone shows the time.
