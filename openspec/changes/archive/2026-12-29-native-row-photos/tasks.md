# Tasks

## 1. Build it

- [x] 1.1 Modify `topo/picture/usePhotoLoad.ts`, `TopoPicture.tsx` and `thumbnail/TopoThumbnail.tsx`: the hook remembers per path and size what was there and answers `seen`; `SEEN` leaves `TopoPicture`. Both pictures are keyed by the photo's path, in `RouteScreen.tsx` and in the row. Check: a step between
      two routes on one topo keeps the large photo without a fade, as before.
- [x] 1.2 Create `ui/kind/RowPicture.tsx` and modify `ui/kind/LinkRow.tsx`: `topo`, the two layers, 42 pt without a taller row, the separator. Check with `inspect`: 58 and 64 pt as on `develop`.
- [x] 1.3 Modify `ui/kind/LinkCard.tsx` and hand the topo on in `map/place/body/PlaceBody.tsx`, `route/section/BelongsTo.tsx`, `route/page/RouteBody.tsx` and `route/page/foot/ReferencedBy.tsx`. Check in the app: a sector's sheet, a block's
      sheet, "Belongs to" and "Referenced by" each show a photo, and a step to a sibling keeps the small one without a fade.
- [x] 1.4 Modify the stories of these parts: a photo with and without a line, a photo that does not load, no topo, a mixed card, loading, and a button that gives and takes the topo. Check: each opens on a device.
- [x] 1.5 Modify the entry on `src/topo/` in `apps/native/AGENTS.md`: which row draws the thumbnail, and what remembers a photo.

## 2. Check it

- [x] 2.1 First screenshots for iPhone and Android to the owner, before the review.
- [x] 2.2 The four places of 1.3 with `/grnyte-verify-native` on both platforms: phone, tablet and foldable, portrait and landscape, light and dark, German, largest text; row heights the same with photo, icon and while loading.
- [x] 2.3 Recordings on both: the photo arrives, does not load, the topo comes and goes, a step to a sibling, a route's page opened a second time; with and without reduced motion. On Android reduced motion was recorded for the step and the reopened page only, and a topo that comes or goes was recorded on iOS only.
- [x] 2.4 A screen reader hears a row as before, and the pictures do not make a page say "Loading". TalkBack was heard on rows whose photos were there; while they load, the tree was checked on iOS.
- [x] 2.5 With the real disk cache: offline a photo seen before shows, one never seen leaves the icon, and it comes once the connection is back.
- [x] 2.6 On the Android phone, before and after: scrolling a long list, and opening a block with many routes. The numbers go into the design.
- [x] 2.7 Read the web's rows again and bring the table of differences up to date.
- [x] 2.8 Prettier, eslint, native tests and typecheck, `lint:unused`, `lint:duplication`, `lint:health`.

## Discovered

- [later] #1779 A loading box that is there from the start flashes before it pulses. The shared `Placeholder` does it, not the rows.
- [later] #1780 The close button of a raised sheet is hidden on the closed iPhone foldable.
