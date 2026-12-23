# Design

"Shared" is `packages/shared/src/map/markers/`, "web" is `apps/web/src/lib/map/markers/`, "native" is
`apps/native/src/map/markers/`. A zoom is counted on 256 px tiles, as the shared rules do; MapLibre's is one less. No
data is read or written differently, and there is no schema change.

No new module: the shared folder already holds more than the seven its `AGENTS.md` allows, so everything goes into the
file that owns the subject.

## 1. The outline as a ring

The web holds an outline as an OpenLayers polygon in map metres, the native app as longitudes and latitudes. The shared
rules take a third form both can make: a `Ring`, the closed outline around the marker's centre in map metres, y down.
Pixels at a zoom are the ring divided by `resolutionAt(zoom)`, so one ring serves every zoom and side.

- `ringAround(centre, hull)` in shared `names.ts` makes it from longitudes and latitudes.
- Native `ringOf(place)` keeps it in a `WeakMap` by the `hull` array. A selection keeps those arrays; a filter makes new
  ones, and then each outline is projected once more, not once per side and zoom.
- Web `ringOf(marker)` makes it from the polygon's coordinates and keeps it in the marker's existing `cached` store.

## 2. Name rules in shared `names.ts`

`NameLook<T>` is what an app passes in: `gap` (pixels from a marker's edge to its name), `selected?` (a key),
`ringOf(marker)` and `widthOf(marker)`.

| Export                                                                                                  | Takes over from                                    |
| ------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `besideMarker(marker, zoom, look)`: radius and gap, or 0 once the marker has handed over                | both `nameStart`s                                  |
| `isCovered(marker, ring, zoom, selected?)`: its own marker hides the outline                            | web `isCovered`, native `isCovered`                |
| `nameStart(marker, zoom, side, look)`: the web's rule as it is today                                    | web `findNameStart`, native `nameStart`            |
| `sureNames(markers, zoom, look)`: side and start of each name that always shows at a whole zoom, by key | web `sidesOf`, the loop body of native `sureNames` |
| `selectionBox(at, { outline, radius, start, width })`                                                   | web `selectionBox`, native `boxAt`                 |
| `FOOT_GAP`, `shownWidth(kind)`, `acrossOf(ring)`, `footOf(ring)`                                        | the copies in both apps                            |

"Handed over" is one rule: `fade('marker')` under 0.05. The web rounds the fade to tenths and asks for 0, which is the
same.

`sureNames` settles the selected marker below when it is an area or sector, as the web's does. The native app calls it
once per whole zoom without a selection, and then `makeRoom` for the open place, as today.

**The one rule that stays apart.** The open place's name on the native map always starts below its whole outline, also
while its marker shows: MapLibre lays a start out once per whole zoom, and the point under the outline is the only one
that holds between them. The web draws again at every step and lets the name stay between marker and outline. Native
`nameStart` therefore answers the selected case itself, from `besideMarker`, `footOf` and `FOOT_GAP`, and hands every
other case to the shared one.

`startPast` gets a `scale` (pixels per unit of the line, 1 by default), so no scaled copy of a ring is made. Beside it,
`reachOver(line, side, options)` answers `{ crosses, far }`: whether the line runs through the name, and how far from the
centre it reaches over the name's width. `startPast` is built on it. An option `grow` (1 by default) asks the first
question for a line that grows up to that many times.

A marker without a ring is never covered. The web's `hullStyle` keeps its own size check for a missing hull, and
measures the ring with the shared `acrossOf`.

## 3. Names that hang from their outline (native)

MapLibre evaluates a feature's `text-radial-offset` once per whole zoom, while an outline grows with every step of a
pinch, to twice its size. A name whose start was pushed past the outline at zoom z is therefore crossed by it before
z + 1. A name anchored to a point on the outline moves with it.

- `hangOf(place, zoom, side, start, look)` in native `names.ts` answers `undefined` where the name can stay on the
  marker's point: no outline, an outline its marker covers (it is not drawn), or one that does not run through the name
  at any zoom from z to z + 1 (`reachOver` with `grow: 2`). Otherwise it answers a point and the rest of the start.
- The point lies straight out from the centre to that side, as far as the outline reaches anywhere over the name at z
  (`far`), not where the outline crosses that line: its farthest corner is often off to one side, and grows away from the
  crossing. An outline is convex and holds its centre, and a name covers less of the ground as the map zooms in, so at
  s times the size the outline over the name reaches s times `far` at most, which is where the point is.
- The rest is `start - far`. At whole zoom z the name sits exactly where it does today. It is never negative (MapLibre GL
  reads that as 0): a pushed start is `far` and the gap, and an outline that does not reach the start yet ends before it.

What becomes of it on the map:

- **Names that always show** (`sure-*`): each belongs to one zoom, so its feature takes the hang point as its geometry and
  the rest as `start`.
- **Names below their marker** (`name-<band>-below`): one feature serves several zooms, and its point cannot depend on
  the zoom. A name that hangs at zoom z gets a feature of its own in the `points` source, with `hung` (its label band and
  z), `start`, `name`, `key` and `sort`, and the place's own feature carries `h<z>: 1` and is left out there. Both kinds
  are drawn by the one below layer, because `symbol-sort-key` lets the place with more routes keep its name within a
  layer only. The `n<z>` properties and their `step` over the zoom go away: every start that is not `besideMarker` hangs.

The layer's filter is built from the zooms it covers, each a literal: a hung feature passes where `zoom` is z and `hung` is
that band and z, a place's own feature where `zoom` is not z or `h<z>` is not 1. A filter sees whole zooms, as
`showsBare` already relies on. That uses only `all`, `any`, `==`, `!=`, `get`, `zoom`, `coalesce` and `+`, and compares only with
literals, as the file does today on both platforms, because a value MapLibre accepts on one can stop the map on the
other.

## 4. Plate and number

In shared `look.ts`, next to `plateSizes`:

- `plateOf(kind | 'dot', theme)`: corner, fill, outline and size of each plate.
- `plateLayers(theme, plate, ring?)`: the rounded squares to draw, bottom to top, each with colour, opacity, side,
  corner radius, `x` and `y`; the image's side `total`; and `inset` and `scale` for what is drawn inside. The shadow's
  steps, drop and opacity move here.

In shared `donut.ts`:

- `Count` is `center`, `color` and `fontSize`, what `countSvg` takes beside the text today, and the `text`.
- `donutCount(total)` and `blockCount(text, color)` hand it out.
- `buildGradeDonutSvg(grades, total, size, withCount = true)` leaves the number out on request.

The web turns layers into `<rect>`s and native into Skia calls. Two drawings stay on purpose: one writes text for feed
cards and OpenLayers, the other paints a canvas, and Skia ignores an SVG's vertical text alignment.

## 5. Native files

`MarkerLayers.tsx` keeps the sources and what they hold. Its layers move to `layers/`:

- `outlineLayers.tsx`: tint, shadow and outline of all hulls and of the open one, and `showsBare`.
- `pointLayers.tsx`: previews, dots, markers, those that fade, and their unseen copies.
- `nameLayers.tsx`: the names that give way and those that always show, the features of the latter, and
  `nameLayerIds(plan)`, built from the same id helpers the layers take their ids from.
- `stack.ts`: the empty layers that keep each part in its place.

The first three export functions that return arrays of `Layer` elements, not components: `GeoJSONSource` clones its direct
children to hand them the source's id. All stay below the health limits; `.fallowrc.jsonc` names the files that draw on
the map surface, and the new ones join them. The fading of markers and outlines came from the base branch and is only moved.

## 6. Speed (#1471)

Measured with a made-up region of 2,970 places, 810 of them areas or sectors, in Node without its JIT, which runs
JavaScript the way Hermes does: `sureNames` 151 ms, `placesOf` 117 ms, `pointFeatures` 78 ms. On the phone the issue
measured about eight times that.

- One ring per outline instead of a projection per side and zoom (section 1).
- `reachOver` is one loop without arrays, and `acrossOf` keeps the width of each ring.
- The grid in `placeNames` uses numbers as keys and visits its cells directly. A box in several cells is counted once by a
  mark on the entry in place of a `Set`.
- `placesOf` groups with `push`.

The result must be the same: the same names, sides and starts before and after on that region, compared once by hand, and
the tests of `names.test.ts` unchanged. The measurement the issue asks for, a Release build on a phone, needs a native
build and stays open on it, so the pull request does not close #1471.

## 7. The small ones, decided

| Finding                                                   | Decision                                                                                                                                            |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Map scale written again in `selection.ts`                 | Already gone: `pointAt` uses `resolutionAt`. The copy left in `selection.test.ts` goes too.                                                         |
| Glyph version is a sum of lengths                         | `scripts/glyphs.mjs` writes `{ version, ranges }`, the version a SHA-256 of the ranges.                                                             |
| The appearance switched twice before the style has loaded | Stays: `BaseMap` counts the loads and mounts what is drawn afresh with each, so layers put on a style about to be replaced come back with the next. |
| The second layout 300 ms after a group of images          | Stays: MapLibre reports no event for a loaded image, and on a Pixel 5 no marker stayed away.                                                        |
| `@fontsource/roboto` declared only by the web             | Declared by the native app as a development dependency, same range.                                                                                 |
| A parking glyph Skia refuses is skipped                   | It throws, like the donut: the path is a constant, so the first run would show it.                                                                  |

## Risks

- **The web's look cannot be checked in a browser**, because the local database is down. Instead the SVG of every plate
  kind, theme and ring state is rendered before and after and compared pixel by pixel, and the web's marker tests run
  unchanged.
- **Android**: the new filters and the hung names have to be seen there as well as on the iOS Simulator.
