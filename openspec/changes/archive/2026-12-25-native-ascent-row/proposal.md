# The ascent row in the app

## Why

The app shows no ascent anywhere. The list of a route's ascents (#1334), the ascent form, the profile and the feed all
need one, so the row comes first, as a component of its own.

## What Changes

- An ascent row: who, how it went, when, the grade and rating they gave, the start of their note and their photos. A tap
  opens it in place: the whole note, larger photos, temperature and humidity, and the actions the reader may take.
- The read of a route's ascents with their climbers and files from the device.
- The search row's grade tag and stars become components that both rows draw.

## Non-goals

- A screen that shows the row: the list of #1334 is a change of its own (`native-route-ascents`).
- What the actions, the climber's name and a photo lead to: the screen that shows the row decides.

## Capabilities

### New Capabilities

- `guidebook/ascent-row`: what the app's ascent row shows, how it opens, what it offers and what a screen reader hears.

### Modified Capabilities

None.

## Impact

- `apps/native`: `ascents/ascent.ts`, `ascents/row/`, `route/` (new), the search result row, `i18n/ago.ts`,
  `ui/motion/useLayoutMotion.ts`.
- `apps/web`: the comment on `ascents` in `schema.ts` records the columns the app reads. No server or web behaviour
  changes, no new messages, no native build.
