# Design

## Context

All paths are in `apps/native/src/icons/`.

- `Icon.tsx` asks `symbolOf(name, filled, os)` for the symbol: `{ sf }`, `{ md }` or nothing. It draws an `md` as `Svg` and `Path` from the paths in `generated.ts`.
- `nativeIcon(name, filled)` gives a native control the vector file of a Material Symbol, from `drawables.ts`. `nativeIcon.ts` is its iOS twin and answers the SF Symbol's name.
- `generate.ts` writes `generated.ts` and `drawables.ts` from the shared list. It leaves the files out for names that have a Material Symbol but no SF Symbol, because no native control draws those.

A release build compiles every vector file it imports into its resources. React Native's `Image` can draw a compiled one only. What `Image.resolveAssetSource` answers for a file tells which it is,
read from the sources of React Native 0.88, `expo-asset` 58 and `@expo/ui` 58:

| Where                                                       | Address                                      | `Image` draws it                             |
| ----------------------------------------------------------- | -------------------------------------------- | -------------------------------------------- |
| Release build, its own bundle                               | A resource name, without a `:` or `/`        | Yes                                          |
| Release build, over-the-air update, content the build has   | A resource name, from the path in the update | Yes, if the build has it under the same path |
| Release build, over-the-air update, content the build lacks | `file://…`, plain XML                        | No, stays empty                              |
| Bundle from Metro                                           | `http://…`, plain XML                        | No, stays empty                              |

The `http://` answer comes from `@expo/ui/jetpack-compose`, which the theme always loads on Android; React Native alone would answer a resource name there.

No reads, writes or schema are involved.

## Decisions

### `Icon` asks for the address and falls back to the path

The Material branch of `Icon.tsx` becomes: take the vector file, resolve its address, and draw `Image` where that is a resource name, else the path as today. The rule is a function of its own, `compiled(uri)`, in `symbol.ts`
beside the choice of the symbol, so that a Node test holds it. It asks what the address is, not whether this is a development build, because an update needs the fallback as much.

`Image` gets the source, the size and `tintColor`, and the same file as `defaultSource`: `source` alone loads in the background, and in the recording of a cold start the symbols came in one by one after the texts. With both, all of them were there in the frame of the texts. `defaultSource` alone does not work, because React Native then puts a transparent image over it. React Native lets the system tint the vector with the color's alpha over the whole drawing, so `splitAlpha` stays with Lucide only. `fadeDuration` is 0 by default for a resource.

Alternative: put the files into the native project with a config plugin, so that development builds have them too. Every new icon would then need a new native build before it shows at all, and still a fallback until everybody has it.

### Every Material Symbol gets its file

`generate.ts` writes `drawables.ts` from every name with `md`: six more files. `Icon` takes the file from `nativeIcon`, which already differs per platform, so the iOS bundle still holds none of them. The type of `nativeIcon` stays as
narrow as it is, because a native control needs a symbol on both platforms; `Icon` widens it with a cast where it already knows that the name has a Material Symbol. No new module.

### Tests

`symbol.test.ts` holds `compiled`, and `generate.test.ts` that every Material Symbol of the list has both a path and a file. How an icon looks has no runner here: a temporary screen in a release build shows every icon drawn both ways, and
their pixels are compared.

### The measurement

The benchmark of #1763, whose code is in a comment on #1792. It mounts 41 of each on an empty page: whole route rows with and without a photo, and their parts (three stars, the arrow, the tile, the grade, two texts), five times
each after a round to warm up. It logs the medians until the parts are built and until they are on the screen. One addition: a temporary switch in `Icon` that forces the path. One release build then measures both ways in one run, on the same phone in the same state. It has an app id of its own. Neither it nor the switch is committed.

### What was measured

Release build on a Pixel 5, one run, medians of five rounds, in ms. "Built" is until the layout, "shown" is two frames later. "Image alone" is without `defaultSource`.

| 41 of each         | Path, built / shown | Image alone, built / shown | As built now, built / shown |
| ------------------ | ------------------- | -------------------------- | --------------------------- |
| Route row          | 236 / 401           | 134 / 268                  | 136 / 299                   |
| Route row, photo   | 482 / 979           | 376 / 886                  | 351 / 905                   |
| Route row, 12 only | 69 / 145            | 53 / 123                   | 61 / 138                    |
| Three stars        | 95 / 174            | 40 / 101                   | 51 / 126                    |
| Arrow              | 50 / 82             | 22 / 57                    | 23 / 76                     |
| Tile               | 97 / 147            | 47 / 98                    | 45 / 110                    |

About 100 ms of the 401 are gone. What is left is the texts and views of 41 rows at once (#1786) and, in rows with a photo, the photos.

Every icon was drawn both ways at 12 to 48 points in light, dark and a see-through color. At whole pixel sizes only the smoothing of the edges differs. At 14, 15 and 17.6 points, which are no whole number of pixels, some icons sit one pixel further.

## Risks / Trade-offs

- [React Native loads a resource in the background, so an icon could show a frame later than its row, or be missing for a frame when it changes to a symbol not used before] → seen in the recording, so the same file goes in as `defaultSource` too, which
  React Native loads at once, on the main thread. That costs about 30 ms for 41 rows.
- [React Native writes "Don't know how to round that drawable" to the log per image] → harmless. It comes from the image library's rounding, which these icons do not use. It has no switch.
- [An update that renames or moves an icon file without changing its content, such as from `image` to `photo`, gets a resource name that the build lacks, and the icon stays empty] → accepted: native controls have the same limit today. `apps/native/AGENTS.md` says that such a rename needs a new build.
- [The address in an over-the-air update is read from the sources, not seen] → no update is published yet. The fallback itself is seen with Metro, which takes the same branch.
- [A development build draws the path, so the release way is seen in release builds only] → said in `apps/native/AGENTS.md`.
- [14 of the files mirror themselves in a language that is read from the right] → the app has English and German only.
