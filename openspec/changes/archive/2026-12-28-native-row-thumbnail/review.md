# Plan review

Status: clean, 2026-12-28

Round 1: `32aa1158c`. Round 2: `0725ceaec`.

## Paraphrase, round 1

**What this proposes.** A new native component, `TopoThumbnail`, shows a topo photo as a small rounded square for list rows. With a route's line, it cuts a square around that line and draws it alone. Without one, it shows the middle of the photo. Photo and line fade in together over a pulsing ground, and a node from the caller replaces a photo that fails. The data for rows and the use in rows come in later pull requests.

**How the existing system works.** `TopoDrawing` paints route lines as SVG over a photo that fits its box. It takes a `Drawing` that `drawingOf` makes in the photo's coordinate space (`spaceOf`). `PhotoGround` pulses until the photo covers it. `MediaImage` loads account photos, cached on disk, and retries on a new session or connection. Points are fractions of the photo, or in old rows pixels of the stored photo.

## Paraphrase, round 2

**What this proposes.** A new native component, `TopoThumbnail`, draws a topo as a small rounded square for the start of a row, at a size the caller gives. With a route's line it cuts a square around that line and draws it alone, with strokes at 0.6 of the viewer's width. Without a line, or with one that cannot be placed, it shows the middle of the photo. Photo and line fade in together over a pulsing ground, and a node from the caller stands in when the photo fails. It is silent to screen readers. The data (#1762) and the use in rows (#1763) are separate pull requests.

**How the existing system works.** `TopoDrawing` draws route lines as SVG over a photo that fits its box, from a `Drawing` that `drawingOf` makes in the photo's space (`spaceOf`: stored pixels, or the shape the loaded photo told). Stroke widths follow `Drawing.dp`. `PhotoGround` pulses until the photo covers it, and its `Placeholder` makes `LoadingScreen` say "Loading" through `ShownContext`. `MediaImage` loads an account's photo, cached on disk per size, and tries again with a new session or connection. A line's points are fractions of the photo, or in old rows pixels of the stored photo.

## Claims

Checked at `32aa1158c`: all hold (`TopoDrawing`, `drawingOf`, `spaceOf`, `dp`, `PhotoGround`, `MediaImage`, the 256 derivative and its arithmetic, the web's row, the CSS transition under reduced motion), except that not every row starts with an icon through `LinkRow` (#P1).

## Findings

| #    | raised by         | file          | severity   | claim                                                                                                       | status | reason                                                                               |
| ---- | ----------------- | ------------- | ---------- | ----------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------ |
| #P1  | grounding         | `proposal.md` | blocker    | "Every row starts with the icon (`LinkRow`)": the viewer's and the search's rows are others                 | fixed  | The rows meant are named                                                             |
| #P2  | reader            | `tasks.md`    | major      | `[later]` items without an issue number                                                                     | fixed  | #1762, #1763                                                                         |
| #P3  | reader            | `design.md`   | major      | "A photo seen before shows offline" holds per size only                                                     | fixed  | Worded per size in design and spec                                                   |
| #P4  | grounding         | `tasks.md`    | major      | The offline and retry checks cannot be done in stories                                                      | fixed  | Moved to #1763                                                                       |
| #P5  | grounding         | `spec.md`     | major      | `PhotoGround` makes `LoadingScreen` say "Loading"                                                           | fixed  | Decided in design: a context of its own; in the spec                                 |
| #P6  | reader, grounding | `design.md`   | apply-note | `missing` passed on to `MediaImage` would never show                                                        | fixed  | Said in design                                                                       |
| #P7  | reader            | `design.md`   | apply-note | No points, and pixels that do not match the stored size                                                     | fixed  | `canEditPoints`, and no points count as no line                                      |
| #P8  | reader, grounding | `design.md`   | apply-note | No width or way for the thinner strokes                                                                     | fixed  | 0.6 through `dp`                                                                     |
| #P9  | reader            | `proposal.md` | apply-note | The fade under reduced motion differs from `TopoPicture`                                                    | fixed  | Named, with its reason                                                               |
| #P10 | grounding         | `design.md`   | apply-note | No box named before the shape is known                                                                      | fixed  | It fills the tile until then                                                         |
| #P11 | reader, grounding | `design.md`   | nit        | A long traverse on a wide photo loses its ends too                                                          | fixed  | Added                                                                                |
| #P12 | grounding         | `tasks.md`    | nit        | 1.2 and 1.4 have no check of their own; 1.4 does not say modify; 2.1 is ticked                              | fixed  | 1.4 and 2.1 reworded. 1.2 is checked by 2.2 and 2.3: the app has no component runner |
| #P13 | grounding         | `spec.md`     | nit        | "or does not match it" promises more than `canEditPoints` detects: pixels that fit a wrong stored size pass | nit    | The viewer draws such a line at the same wrong place                                 |
