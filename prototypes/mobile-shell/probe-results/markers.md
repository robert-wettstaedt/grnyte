# Map marker spike (#1364)

`src/app/explore/markers.tsx`, opened with "markers" on the start screen. iPhone 17e simulator, iOS 27.2,
debug build, MapLibre React Native 11.5.2, Skia 2.14.0. Zooms are the web's. Android is
a Pixel 5, debug build, tapped and pinched by hand.

| Check | iOS | Android |
| --- | --- | --- |
| A donut from `buildGradeDonutSvg`, drawn by Skia, shows in a symbol layer | pass, count drawn apart | pass |
| Tints fade and outlines stay when pinching across 11 and 14 | pass; quarter-level swaps checked at 11, 12.5, 13.9, 14.1 and 14.25 | pass, after the flash fix below |
| A name never covers a marker that is not fading | pass, after two fixes | pass at 13 and 15 |
| Colliding names hide by priority, every marker stays | pass | pass at 15 |
| A tap 15 points off a small dot hits it; where two overlap, the topmost wins | pass | pass |
| Native zoom is the web's minus 1 | pass, distances within 1 point | not measured |

## What the native map must do

- **One drawn layer and one unseen layer per group.** An icon blocks names at any opacity, 0 included, so a
  single layer hides sector names while the blocks are still invisible. The drawn layer ignores placement and
  covers the group's whole zoom range, from half a level early. A copy at opacity 0 blocks names, from the
  middle of the group's own swap to the middle of the next. Separate layers for fading in, solid and fading out
  made every marker blink twice per swap: MapLibre fades in the symbols of a layer that comes into range.
- **Glyphs in the image.** Text beside an icon does not grow with `icon-size`. Parking's "P" is part of its
  image; a block's count needs its own larger `text-size` while selected.
- **Parking's ring** is an image too, a rounded square. A circle layer cannot follow the square.
- **Name gap.** Marker radius, plus its outline, plus 5 points. Without the outline every marker hid its
  own name: icon and text each add 2 points of collision padding.
- **Fades per layer, never per feature.** MapLibre works out an opacity that reads both zoom and a feature
  property at whole zooms only and blends in between, so a quarter-level swap took a whole level. Shapes with
  the same `fullFrom` and `handover` share a layer, whose `interpolate` has plain numbers from `fade`, with
  stops at 11, 13 and 14 and a quarter level after each.
- **No dots in property names.** On iOS, reading a property named `tint14.25` found nothing and the opacity
  fell back to 1, so hulls turned solid.
- **Layer order.** Layers mounted after the first render landed above the others, whatever their place in
  the tree, and names then covered markers. Mount all layers at once, or place late ones by id.
- **Image names.** Registering an image again under the same name kept the old one. Put the theme and
  everything else that changes the picture into the name.
- **Donut count.** Skia ignores the SVG's vertical text alignment, so the number sits too high. Strip the
  `<text>` and draw the count with Skia.
- **Fonts.** A font the glyph server lacks hides the whole symbol layer, icons included. Offline maps need
  bundled glyphs.
- **Dark mode.** The web inverts its base map, this screen does not, so the dark theme's pale outlines are
  hard to see here. The native base map has to darken too.

## What changed after the first run

In the first run, children faded in a level before the handover and parents faded out a level after it, so
both piled up. Since then parent and child swap over a quarter level with the parent on top, parking is a rounded square, and a block without routes shows
"0".

## Real distances

The seeded region is far too sparse. Three real sectors with 55 blocks, moved to a made-up place with their
distances kept (`scripts/scramble-region.mjs`), compared by share of blocks whose count another marker covers:

| Zoom | Seeded | Real |
| --- | --- | --- |
| 14 | 0% | 93% |
| 15 | 0% | 85% |
| 16 | 0% | 62% |
| 17 | 0% | 40% |
| 18 | 0% | 24% |
| 19 | 0% | 4% |

At 14 the 55 blocks form 7 piles, the largest of 22. "Covered" means two centres less than 14 points apart.

Since then a block without room is a dot (`roomZooms`). In the real sectors that gives this, with no full markers
overlapping before 20:

| Zoom | Full markers | Dots | Dots mostly under a full marker |
| --- | --- | --- | --- |
| 14 | 7 | 48 | 25 |
| 15 | 14 | 41 | 21 |
| 16 | 19 | 36 | 9 |
| 17 | 32 | 23 | 7 |
| 18 | 43 | 12 | 3 |

- **Counts belong in the image.** MapLibre draws all icons of a layer, then all its texts, so the count of a covered
  block showed through the marker on top.
- **Selected markers get a layer of their own** above the others; a selected block is full size there even while it
  has no room.

## Camera on a tap

With a stand-in sheet over the lower half, `reveal` left a visible dot's map still, slid a covered marker clear of the
sheet at the same zoom, and zoomed out 0.4 levels to show a whole area. Projecting the selection, computing the move and
reading the new centre back with `unproject` needs no map padding and no projection maths of its own.
