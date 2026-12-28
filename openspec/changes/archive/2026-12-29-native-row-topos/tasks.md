# Tasks

## 1. Read the topos of a block anywhere

- [x] 1.1 Modify `topoQuery.ts`: take the topo list out of `blockToposQuery` as `toposIn(block, route?)` and its parsing out of `blockToposOf`
      as `toposOf`, add `topoIn(block)`, `Photo` and `RowTopo`. `topoQuery.test.ts` stays green unchanged.
- [x] 1.2 Remove the private `parse` of `details.ts`: `json` (`@grnyte/shared/powersync/rows`) does the same. `details.test.ts` stays green unchanged.

## 2. Give the rows their topo

- [x] 2.1 Modify `details.ts`, test first in `details.test.ts`: a block's row in an area gets its first topo with a photo. Cases: no topo, a topo
      without a file and one with a file without a path, several topos stored out of order, no stored size, an area's row.
- [x] 2.2 Modify `details.ts`, test first: a route's row in a block gets its best topo and line. Cases: no line, the longer of two lines, two equal
      lines, a line that cannot be read beside one that can, a deleted route.
- [x] 2.3 Modify `references.ts`, test first in `references.test.ts`: the same for a block and a route that mention the route, with another
      route's longer line on the same topo, and none for an area. The narrowing is checked on the raw row: `bestTopo` would hide it.
- [x] 2.4 Modify `routePage.ts`, test first in `routePage.test.ts`: `block.topo`, with a photo and without one.
- [x] 2.5 Modify the line on `src/topo/` in `apps/native/AGENTS.md`.

## 3. Check it

- [x] 3.1 Measure the final statements against `develop` as in the design, the parsing included, and check that their query plans scan no topos, lines or files.
      Update the design's table.
- [x] 3.2 Prettier, eslint, native tests and typecheck, `lint:unused`, `lint:duplication`, `lint:health`. Nothing visible changes, so
      nothing is driven in the app.
- [x] 3.3 Write on #1763 what the rows need to know.

## Discovered

- [ ] [later] #1763 The rows show the thumbnail.
