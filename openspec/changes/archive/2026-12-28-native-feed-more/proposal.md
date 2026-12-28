# "2 more" opens the rest of the climbs

## Why

An entry of the native feed shows four climbs of a session and counts the others in a line, "2 more · 1 photo". Nothing happens when that
line is tapped, so the other climbs, their notes, photos and reactions cannot be reached from the feed (#1614).

## What Changes

- A tap on the line shows the rest of the climbs in place, below the first four. The line then says "Show less", and a tap closes it again.
- The line has the arrow of the rows that open, shades when it is pressed, and tells a screen reader that it opens.
- Every reaction stands at the climb it belongs to, also at one behind the line. One on an event that has no row of its own, such as a photo
  that was logged before its climb, stands in the row of that climb.
- The climb a claim is about always stands first, also when it was logged fifth or later.

## Non-goals

- The web: its cards look and read as they do today.
- Entries about several places: they are not merged yet (#1579) and take the same line over in their own pull request.
- The line does not say that reactions are behind it.
- A page for a single event, comments, and another number than four.
- The shared fades of #1675. The line takes the motion from `useLayoutMotion`, where that issue will change it for all.

## Capabilities

### New Capabilities

None: `skip_specs`, like the other parts of the native feed.

### Modified Capabilities

None.

## Impact

- `packages/shared`: `eventCard` and `cardView` take the most rows they give, with today's four as the default; a leftover reaction bar says
  which row it belongs to.
- `apps/native`: `feed/ascent`, `feed/rows`, `feed/card`, `feed/data/useFeed.ts`, and the hint of `ToggleRow`.
- No route, table, message or remote function changes. All words exist: `events_moreEntities`, `events_summaryFiles`, `common_showLess`.
