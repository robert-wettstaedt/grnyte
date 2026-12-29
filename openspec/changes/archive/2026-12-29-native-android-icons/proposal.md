# Android draws its icons as native images

## Why

A block with 41 routes shows an empty sheet for more than half a second on Android, and the icons are most of what a row without a photo costs (#1792, measured in #1763). `Icon` draws each one
as an SVG in JavaScript: three native views and three components, five times per route row. The owner does not accept a lag of nearly a second.

## What Changes

- On Android, `Icon` draws a Material Symbol as one native image, from the vector file that the build already contains for native controls. Filled ones too.
- The path in JavaScript stays as the fallback wherever the build does not contain the file: while developing with Metro, and for an icon that came with an over-the-air update.
- Names without a Material Symbol stay Lucide. iOS stays as it is.
- Every Material Symbol gets a vector file in the build, also the few whose name has no SF Symbol and which only `Icon` draws today.

Nothing changes in how an icon looks.

## Checked before building by hand

| Option                                  | What it does, and why it is taken or not                                                                                                                                                           |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React Native `Image` with a vector file | **Taken.** One native view, sharp at every size, tinted by the system. Three stars in 41 rows: 31 ms instead of 109 ms. It draws only files compiled into the build                                |
| Expo UI `Icon`                          | A Compose view. As a leaf in a React Native row it swallows the touches of the row (known in `Icon.tsx`)                                                                                           |
| `expo-symbols` on Android               | Draws the symbol as text of a font it loads first, in a view of its own. Its component always loads the font after the first drawing, and it lacks our own drawings (`bolt_fill`, `circle_dashed`) |
| `expo-image`                            | Loads asynchronously through a cache for photos. In the measurements a row with a photo took longer to build than one with icons                                                                   |
| PNG files                               | Work everywhere, but are not sharp from 12 to 48 dp and in large text without several files per icon                                                                                               |

## What moves

| Change                                                                               | Motion                                                               |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| An icon changes its color, such as the bar's tabs                                    | At once, as today                                                    |
| An icon becomes another one or a filled one, such as copy to check, or play to pause | At once, as today. No frame without an icon: the recording checks it |
| An icon comes with its row                                                           | As today: with the row, in the same frame or the next ones           |

## Capabilities

### New Capabilities

- `interface/native-icons`: how the app draws the icons of the shared list.

### Modified Capabilities

None.

## Non-goals

- Icons inside Expo UI components, which are native already, and iOS.
- Drawing only the visible rows (#1786), and the cost of photos, texts and motion in a row.
- Speed in a development build, which keeps the path in JavaScript.

## Impact

`apps/native/src/icons/` and its entry in `apps/native/AGENTS.md`. No caller changes. No entity module, route, table, message, URL or remote function is touched. The change is JavaScript and
files that the build compiles in, with no new native code or package.
