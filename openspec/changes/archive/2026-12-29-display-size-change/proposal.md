# The app at a new display size

## Why

The Android app keeps running when the display size changes or a foldable opens onto a screen of another density (#1421), so an open page and
a half-filled form stay. Some of what is on screen keeps the pixels of the old density. #1771 fixed that for the still maps only (#1787).

Measured on a phone (Android, 440 to 320 dpi with the app open, against a fresh start at 320 dpi):

| What                                                                              | After the change                                       |
| --------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Texts whose words sit in nested `<Text>`, and some others                         | old size in a new box: too large and cut at the bottom |
| Header bar of a page that was open                                                | old height and side insets                             |
| Compose parts of a page below the open one (action tiles, bottom bar, back arrow) | old size, overlapping                                  |
| Dashed border with round corners ("Choose" in the ascent form)                    | solid                                                  |
| Drawing without a `viewBox` (`OldPlace`)                                          | shifted (#1771, covered by a key today)                |
| Icons, topo lines, charts, plain texts, scroll, opened rows                       | right                                                  |

Read in the code and not seen on the phone: a drawing with a `viewBox` that changes after the display size did (another topo line is marked, an icon gets
filled) mixes both densities, so its new part has the wrong size.

The cut texts are in the feed's sentences, the names, headings and grade badge at the top of the ascent form, the labels of a profile's
numbers and the title beside a route's kind.

## What Changes

- Map markers, still maps and dashed borders look after the change as they do after a restart.
- Not the rest of the table: it needs patches of three libraries, which were built and left out (see "Outcome" in the design).

## Capabilities

### New Capabilities

- `interface/native-display-size`: what an open app shows after the display size changes.

### Modified Capabilities

None.

## Non-goals

- Text size: it works, and stays as it is.
- iOS: its density never changes while an app runs.
- The keys on the two maps themselves (`Map` in `BaseMap`, `MarkerMap`): they are for MapLibre, which has its own fault.
- Letting Android restart the activity instead: it would lose the open page and the form (#1421).
- React Native 0.89, which fixes the texts behind a flag. Expo SDK 58 is on 0.88.

## Impact

Only JavaScript in `apps/native`. No entity module, route, table, mutator, remote function, URL or message changes, and loaded tabs of the web app are not concerned.
