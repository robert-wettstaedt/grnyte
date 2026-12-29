# Proposal

## Why

One topo line with very many points makes a topo unusable for everyone in the region who opens it. The editors never
write such a line, but a save sent straight to the API may hold one, and nothing refuses it.

Measured before any change:

- Server: `topos.saveLines` stored a line of 4 MB in a throwaway database. The code sets no limit of its own.
- iPhone simulator, development build: a line that zigzags through 600 points (7,800 characters) is drawn. One of
  1,000 points (about 13,000 characters) blocks the app for more than 12 seconds. So the drawing gives up long before
  the `RangeError` that issue 1796 names.
- The `RangeError` of `Math.max(...points)`: from between 100,000 and 125,000 points in Hermes on the simulator, from
  between 120,000 and 150,000 in Node, from between 500,000 and 1,000,000 in Safari's engine.
- The longest of the 2,435 lines in the development database has 118 characters and 8 parts, the longest in
  production 154 characters.

## What Changes

- A stored line of more than 1,000 characters is read as no line, as unreadable text already is. The other lines of the
  topo are shown.
- The server refuses to save such a line, because it already refuses what the apps cannot read. It also refuses a line of
  nothing but spaces, which it stored before at any length.

## Non-goals

- Another storage format for lines.
- A limit on how many lines a topo has, or on the size of a request.
- Correcting stored rows. Such a row shows no line, and drawing the route again replaces it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `topo/line-storage`: a line's length is limited, for reading and for saving.

## Impact

- `packages/shared/src/topo/path.ts`: `convertPathToPoints`, which every reader of lines goes through (the native topo
  query, the web mappers and editor, the feed's changed lines), and which `saveTopoLinesSchema` asks before a save.
- `apps/web/src/lib/entities/guidebook/topo/model/dto.ts`: `topoLineSchema`, for a line of spaces.
- No table, URL, remote export or `manifest.id` changes. The `topos.saveLines` mutator refuses more than before, but
  nothing an editor writes in practice: a line drawn by hand needs nearly 60 points to reach the limit. Open tabs
  and older app builds keep working. Until they reload or update they still draw a stored long line, and cannot
  replace it.
