# Tasks

Paths are under `apps/native/src/` unless they name a package. A task that names a test writes it first and sees it fail.

## 1. Rules, no device

- [x] 1.1 `packages/shared/src/topo/order.ts`: `anchorX` and `orderRoutesByTopo` move there with their test; the web app
      imports them from it and `listedFirst` stays. Verify: the web's `order.test.ts` and its callers still pass.
- [x] 1.2 `topo/data/topoQuery.ts`. Test first against the device database: topos in their order, a line of a deleted
      route, an empty path, a topo without a file, a block that is gone.
- [x] 1.3 `topo/drawing/draw.ts`. Test first: a shared start hold once with every line's id, widths
      for a photo drawn smaller than it is stored, the number kept inside the frame.
- [x] 1.4 `topo/drawing/hit.ts`. Test first: a tap on a line, beside it, on a number, on a shared hold stepping through its
      lines, the nearer of two lines, and the same zoomed in.
- [x] 1.5 `ui/sheet/heights.ts`. Test first: the heights of a window, where a let-go sheet rests by place and speed, the
      resistance past an end, the next height of the handle, and the room above with full counted as the middle.
- [x] 1.6 `media/viewer/page/zoom.ts`: where a tap lies in the content at a zoom. Test first.

## 2. Components

- [x] 2.1 `TopoDrawing` and `TopoLine` with stories: one line, shared holds, a marked line, top and top out, no start on
      the photo, the photo missing.
- [x] 2.2 `ZoomView`: the tap answers its place, and the drag that closes is left out where no one asks for it.
- [x] 2.3 `DetailsSheet` with its `SheetOver` and `PanelBeside`, with stories: each height, the panel, a long list.
- [x] 2.4 `TopoRouteRow` and `TopoRoutes` with stories: marked, ungraded, unnamed, a marked row far down.

## 3. The page

- [x] 3.1 `TopoViewer` and its route; the sibling bar for the block's topos; `?route=`.
- [x] 3.2 Loading, not found and offline states.
- [x] 3.3 The temporary list of topos and its button on the debug screen.
- [x] 3.4 `apps/native/AGENTS.md`: the layout entries for `topo/` and `ui/sheet/`, and what cost time.

## 4. Checks

- [x] 4.1 Lines match the PWA on the same topo at rest and zoomed, on an iPhone and an Android phone.
- [x] 4.2 `/grnyte-verify-native`: light and dark, en and de, landscape, text sizes, VoiceOver and TalkBack.
- [x] 4.3 The sweep over the touched paths: prettier, eslint, tests, typecheck, `lint:unused`, `lint:duplication`,
      `lint:health`.

## Discovered

- [later] #1519 `ui/sheet` imports the handle and the surface sizes from the map's folders and `fitted` from the media
  viewer's, and the topo page takes its title from the media viewer's bar: move them to a neutral folder before the media
  viewer uses the sheet.
- [later] #1520 The marker unit, the number disc, the shared start holds and the paint order are written once for the PWA
  and once in `topo/drawing/draw.ts`: one shared geometry.
- [later] #1522 A page opened by a link from outside has no page underneath, so iOS shows no back button on it.
