# Logbook row

## Why

The profile page is to list a person's own ascents (#1551). The app's ascent row leads with the climber, which is the same
person in every row there. The list needs a row that leads with the route.

## What Changes

- A logbook row: how the ascent went, the route's name, where it lies, the route's grade and stars, the note and the photos.
  It opens in place and then also shows the climber's opinion, the conditions and the actions it is given.
- The feed's line with the climber's opinion and the conditions becomes a component that both rows draw.

## Non-goals

- Reading the ascents (#1811) and the page that lists them (#1812).
- What Edit and Delete lead to (#1800, #1801).
- Any change to the look of the feed or of a route's list of ascents.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `guidebook/ascent-row`: adds the row of a logbook, which leads with the route, and limits the row that leads with the
  climber to lists of several climbers.

## Impact

- `apps/native`: `ascents/logbook/` (new), `feed/ascent/AscentItem.tsx`, `feed/ascent/rules.ts`, `feed/rows/`.
- No table, route, server code, message or native module changes. Nothing breaks for tabs or installed builds.
