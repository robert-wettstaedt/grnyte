# Proposal

## Why

At the largest text size on an iPhone, three texts of the native app grow 3.6 times, while the names beside them stop at twice
their size (`MAX_TEXT_SCALE` in `apps/native/src/ui/a11y/textScale.ts`) (#1841). Measured on an iPhone simulator:

- **Map credit:** nearly as wide as the screen. With the phone on its side, the sheet with the results covers its start.
- **Recent searches:** the title, "Clear" and the searches themselves all grow without a limit. In German two searches fit above the
  keyboard, at the default size seven do.
- **First ascent on a route's page:** a name is much larger than the block's name above it, which stops at twice its size.

## What Changes

- The credit stops at twice its size on every map. The limit moves into `CreditText`, so its `grows` prop goes: the only place that
  passed it, the still map in the feed, passed the same number.
- The title, "Clear" and the recent searches stop at twice their size, as the search's results already do. #1841 names only the
  title. Capped alone, it would be smaller than the searches under it.
- The names and the year of a first ascent stop at twice their size.

Checked first: React Native's own `maxFontSizeMultiplier` does this. Nothing is built by hand.

**Effort:** small. **Deviation from the guidelines and Expo UI:** none, Apple asks for text that can grow to at least twice its size.

**Motion:** nothing a person can see changes while the app is in use. The text size is a system setting, and its change moves as
before.

## Non-goals

- The headings of days and groups (#1839). They need another fix: the rows below them grow without a limit, so a heading that stops
  at twice its size would be smaller than its rows.
- The distance line (#1753).
- The tags and the notes on a route's page, which have the same flaw and get an issue of their own.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `map/search-results`: how far the recent searches grow.
- `map/native-controls`: how far the credit grows.
- `guidebook/native-route-page`: how far a first ascent grows.

## Impact

- `apps/native`: `CreditText.tsx`, `StillMap.tsx`, `RecentList.tsx`, `FirstAscent.tsx`. No entity module, route or table, no text.
- JavaScript only: no new native build is needed.
- Client-breaking: nothing.
