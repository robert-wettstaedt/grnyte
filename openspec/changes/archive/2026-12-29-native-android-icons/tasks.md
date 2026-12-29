# Tasks

## 1. Build it

- [x] 1.1 `generate.ts` writes a file for every name with `md` into `drawables.ts`. Test first in `generate.test.ts`: each Material Symbol of the list is in the written `MD_DRAWABLES`. Then `npm run icons -w @grnyte/native`.
- [x] 1.2 Add `compiled` to `symbol.ts`, test first: a resource name, `http://`, `file://`, an empty address.
- [x] 1.3 `Icon.tsx` draws an `Image` where the file is compiled in, else the path. Check: the stories show every icon with Metro on Android and iOS.
- [x] 1.4 `Icon.stories.tsx`: the sizes in use, a see-through color, and an icon that changes name and fill. Check: each opens on a device.
- [x] 1.5 Bring the entry on `src/icons/` in `apps/native/AGENTS.md` up to date, with the renamed file that needs a new build, and the header that `generate.ts` writes into `drawables.ts`.

## 2. Check it

- [x] 2.1 A release build with an app id of its own, the benchmark and a screen with the icons. First recorded there: icons that change name and fill to a symbol not used before, and the first drawing of a list. No frame without an icon, else `defaultSource` (design, risks).
  - Apply note: only an icon that changes must have no empty frame. In a first drawing an icon may come some frames after its row, as the proposal says: record it and put it in the design.
- [x] 2.2 The benchmark: rows and parts, the path and the image in one run. The numbers go into the design, with what is left of the lag.
  - Apply note: "on the screen" in the benchmark is two frames after the layout and does not wait for images. Read it together with the recording of 2.1.
- [x] 2.3 In that build every icon drawn both ways, light and dark, at every size in use: compare the pixels. First screenshots to the owner.
  - Apply note: `react-native-svg` cuts a fractional size to whole points (`KindLine` in large text has one), `Image` keeps it. A difference below one point is expected there.
- [x] 2.4 There too: a tap on a row's arrow presses the row, and TalkBack does not stop at an icon.
- [x] 2.5 With Metro: the icons show on Android through the fallback, and iOS looks as before and its bundle holds no vector file.
- [x] 2.6 Prettier, eslint, native tests and typecheck, `lint:unused`, `lint:duplication`, `lint:health`.

## Discovered
