# Native ascent card

## Why

Most entries of the feed (#1316) are climbs: one ascent, or a session of several. They stand in the frame of #1574 and
are the first thing a reader looks for, so they come before places, photos of places and edits.

## What Changes

- A component `AscentEntry` in the app: the frame, the climbs in one rounded group, and the photos.
- A climb leads with its route, because the frame already names the climber: how it went, the route, the community's
  stars and grade, and two lines of the note. A tap opens it in place and adds the whole note, the climber's own grade
  and stars, and the conditions.
- A claim ("Project Riss sent, 5 sessions over 41 days") is a slim tinted strip at the top of the group, in the web's
  words. The climb it is about comes first below it.
- In a session each climb has its own photos in its row, small until the climb opens. The only climb of an entry has them
  large: above it, or below it when there is a claim.
- The shell of the ascent row of #1334 (press, opening motion, corners, line, screen reader button) becomes a part of its
  own that both rows stand in. The ascent row looks and behaves as before.
- Which message a claim uses, with its rounding to months and years, moves from the web to the shared library, and
  a claim also says which climb it is about.

## Non-goals

- Editing, deleting and reporting an ascent from the feed.
- Reactions (#1576), entries about places and their photos (#1579), edits as one quiet line (#1580).
- The page and its data (#1577, #1578). The component appears in Storybook only.
- Opening a photo from its thumbnail with an animation (#1489).
- New copy.

## Capabilities

### New Capabilities

None. No screen shows the card yet, so the change skips specs; the page brings them.

### Modified Capabilities

None.

## Impact

- App: a new folder `src/feed/ascent`, one new module in `src/ascents/row` with `AscentRow` on top of it, one color role, and `FeedEntry` moves when its content
  grows.
- Web: `projectBanner` in `feed/event/card/card.ts` goes, and `EventCard.svelte` resolves the shared message. Nothing looks
  different, and no URL, remote export or mutator changes.
- Builds on #1574.
