# Tasks

## 1. Build it

- [x] 1.1 Create `cut.ts` with `cut.test.ts` in `apps/native/src/topo/picture/thumbnail/`, test first: a line at each edge, a short line, a line longer
      than the shorter side, a traverse on a wide photo, no line and a line without points, on a wide and on an upright photo, points in pixels with and without a matching stored size, and the line's place in the tile.
- [x] 1.2 Create `TopoThumbnail.tsx` over `TopoDrawing`, `PhotoGround` and `MediaImage`.
- [x] 1.5 Move the load state of `TopoPicture.tsx` into `usePhotoLoad.ts` for both pictures, and let `MediaImage.tsx` report only the failure of the current attempt.
- [x] 1.3 Create `TopoThumbnail.stories.tsx`: a line, a line at the edge, a long line, two start holds, no line, no stored size, a line
      that cannot be placed, photo missing. Another topo in the same place is seen in the recordings (2.3).
- [x] 1.4 Modify the line on `src/topo/` in `apps/native/AGENTS.md`.

## 2. Check it

- [x] 2.1 First screenshots for iPhone and Android to the user, from a sketch, before the review.
- [x] 2.2 The stories on both platforms, light and dark, on a phone and a tablet, and the accessibility tree: the thumbnail is not in it.
- [x] 2.3 Recordings of the photo arriving and of the missing photo on both, with and without reduced motion.
- [x] 2.4 The stories cannot show the disk cache, a new try after a failure or a screen reader on a loading page: note on #1763, whose rows can, that its checks include them.
- [x] 2.5 Prettier, eslint, native tests and typecheck, `lint:unused`, `lint:duplication`, `lint:health`.

## Discovered

- [ ] [later] #1762 The photo, its size and the line for every row, in one read per list.
- [ ] [later] #1763 The rows show the thumbnail.
