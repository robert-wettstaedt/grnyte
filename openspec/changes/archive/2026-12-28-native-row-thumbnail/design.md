# Design

## Context

What exists, all in `apps/native/src/` unless named otherwise:

- `topo/drawing/TopoDrawing.tsx` draws route lines as SVG over its children, a photo that fits its `box`. It gets a `Drawing` from
  `drawingOf(lines, space, box)` (`topo/drawing/draw.ts`). `space` is the coordinate space of the photo: `spaceOf` gives the stored pixels, or
  the shape the loaded photo told. Stroke widths follow `Drawing.dp`, the units of that space per dp on the screen.
- `topo/picture/PhotoGround.tsx` is the ground under a topo's photo: it pulses until the photo has covered it.
- `media/image/MediaImage.tsx` loads a photo of the account and tries again when `attempt` of `useMedia()` changes (a new session or
  connection). `photo(path, 256)` of the same hook is the derivative whose longer edge has 256 pixels. A photo is cached on disk per size: offline the thumbnail shows what a thumbnail, the viewer or a photo tile loaded before at 256, and not what only the route's page loaded at 1024.
- `normalizePoints` and `isNormalized` (`packages/shared/src/topo/path.ts`): a line's points are fractions of the photo, or in old rows pixels of
  the stored photo.

## Goals / Non-Goals

**Goals:** the line of a route can be made out at 42 to 48 points; the thumbnail and the viewer never disagree on where a line lies.

**Non-Goals:** see the proposal.

## Decisions

### The whole topo, larger than the tile, behind a square window

The tile clips. Behind it lies `TopoDrawing` at the size of the whole photo, moved so that the wanted part shows. Photo and line move as one,
and nothing of the drawing is written again. The alternative, a crop by `contentPosition` for the photo and a `viewBox` for the lines, keeps
two crops in step by hand.

`cutOf(space, points, tile)` (new, `cut.ts`, pure) gives the size of the whole photo and its offset:

- The window is a square. Its side is the longer side of the line's bounds plus a quarter, at least 0.6 of the photo's shorter side and at
  most all of it.
- Its middle is the middle of the line's bounds, or of the photo without a line. It never looks past an edge of the photo.
- 0.6 is what the 256 derivative allows: at 4:3 that is about 115 of its pixels for a tile of 48 points, 144 pixels at three pixels to the point.
  Closer up it is visibly blurred. The next derivative has 1024 pixels, about sixteen times the pixels per row, for a list of dozens.
- A line longer than the photo's shorter side loses its ends: a tall line on an upright photo, or a long traverse on a wide one.

### A line whose place is not known is left out

An old line in pixels cannot be placed on a photo without a stored size, or on one whose stored size it does not match. `canEditPoints` (`packages/shared/src/topo/path.ts`) already answers that. For such a line, and for one without points, the thumbnail shows the middle of the photo without a line, as the
web's row does.

### The thumbnail owns the fade, not the image

`expo-image` can fade a photo in (`transition`), but the line above it would stand on the bare ground before. The thumbnail keeps photo and line
unseen and fades both with one opacity (Reanimated's CSS transition, as in `map/place/sheet/SolidGround.tsx`). Without a stored size the photo fills the tile until it has told its shape, and moves to its place then, which nobody sees for the same reason.

### The caller hands in what stands for a missing photo

`missing` is a node. The thumbnail draws it itself, outside the unseen layer, and it fades in while the ground fades out, while `MediaImage` stays mounted for its next try. The icon tile belongs to `LinkRow`, and `topo/` does not learn about kinds.

### One hook knows whether the photo is there

`usePhotoLoad` (new, `topo/picture/`) holds what `TopoPicture` kept itself: whether the photo is there, its shape and the attempt that failed. Both pictures use it. `MediaImage` reports a failure only for the current session and connection: an old request that failed after the connection came back made both show the photo as missing while the next try ran.

### Thinner strokes through `dp`

`TopoDrawing` draws 3 and 6 dp wide. It gets the drawing with 0.6 of its `dp`, as `stageOf` hands on a changed `dp` as `painted`.

### The ground does not speak

`Placeholder`, inside `PhotoGround`, tells `ShownContext` when it shows, and `LoadingScreen` then says "Loading". The rows are there by then, so the thumbnail gives its ground a `ShownContext` of its own that does nothing.

## Risks / Trade-offs

- A list draws one SVG per row → measured on the Android phone in the pull request that puts it into rows, where the lists are.
- A very wide photo has few pixels on its shorter side at 256 and looks soft → accepted.
