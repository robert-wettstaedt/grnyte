# Tasks

## 1. The row

- [x] 1.1 Modify `apps/native/src/ascents/row/opening/OpeningRow.tsx`: `highlight` and `centered`.
- [x] 1.2 Modify `apps/native/src/ascents/row/AscentRow.tsx`: built from `OpeningRow`, its props unchanged. The typecheck and the stories test pass.

## 2. Verification

- [x] 2.1 Prettier, eslint, native tests and typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 2.2 On both platforms: the stories of `AscentRow` whose states differ, and the list beside its picture from before.
- [x] 2.3 A recording on both platforms: no empty strip while a row closes, photos visible while it opens, a quick double tap ends closed, with reduced
      motion everything is there at once.
- [x] 2.4 A note that names a route shows no placeholder when it opens or closes.
      Read, not seen: such a note keeps its key in `RowNote`, whose rule has a test. Storybook has no places to read.
- [x] 2.5 A screen reader still reaches edit, delete and report. Large text.
      The tree was read on both platforms, not heard.
