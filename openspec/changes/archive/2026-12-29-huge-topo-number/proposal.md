# Proposal

## Why

One topo line with a huge number makes the native app fail for everyone in the region who opens that topo. The
editors never write such a number, but a save sent straight to the API may hold one, and nothing refuses it.

Measured with a line of a 39-digit number in a story, on a development build:

- Android phone: `react-native-svg` throws `Invalid number '1e+39'` while the view is created, which React Native
  shows as a red screen. A release build has no such screen, so the exception ends the app (read, not run).
- iPhone simulator: the same number reports `InvalidNumber` as an error log, a red screen in a development build
  only. Nothing is thrown, so a release build should go on without a crash (read, not run).
- A 30-digit number stops neither the parser nor the app, but its line is drawn as a stray stroke across the photo.
- Web, in a Chromium browser: the path is not drawn beyond its first point and the other paths stay. Nothing fails.

## What Changes

- A stored line with a coordinate beyond 100000 in either direction is read as no line, as unreadable text already
  is. The other lines of the topo are shown.
- The server refuses to save a line that the apps cannot read, a huge number included.

## Non-goals

- Another storage format for lines.
- Other values that crash a native view.
- Correcting stored rows. Such a row shows no line in a build with this change, and drawing the route again replaces it.

## Capabilities

### New Capabilities

- `topo/line-storage`: which stored topo lines are drawn, and which the server accepts.

### Modified Capabilities

None.

## Impact

- `packages/shared/src/topo/path.ts`: `convertPathToPoints`, which every reader of lines goes through: the native
  topo query, the web mappers and editor, the feed's changed lines.
- `apps/web/src/lib/entities/guidebook/topo/model/dto.ts`: `saveTopoLinesSchema`, used by the `topos.saveLines`
  mutator and the device queue.
- No table, URL, remote export or `manifest.id` changes. The mutator refuses more than before, but nothing an
  editor writes, so open tabs and older app builds keep
  working. One exception: over a line already stored with a huge number, a tab from before the deploy cannot draw until it
  reloads.
