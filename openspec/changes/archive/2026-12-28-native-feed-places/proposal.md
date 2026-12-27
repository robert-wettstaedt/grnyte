# The feed entry for places and photos

## Why

In the native feed (#1316) an entry about a new area, block or route, or about added photos, shows only its sentence. One cannot see the grade, where
the thing lies, or the photos.

## What Changes

- An entry about new areas, blocks or routes shows each of them as a row in the box that climbs already have: icon, name, stars and grade, and where it lies.
- A tap on a row opens its area or block on the map. A route opens its page.
- The same row stands in an entry about a parking pin, a removed photo, or an edit somebody reacted to. A community favorite has its claim above the row, as a climb has.
- An entry about added photos or videos shows them side by side, as an entry about one climb does. Its sentence still leads to what they belong to.
- Reactions stand in the row they are about. An entry about one thing offers the button to react, one about several only shows reactions that exist.

## Non-goals

- A map in an entry. The web app draws one for a new block. A row leads to the map with one tap, and several maps in a scrolling list cost
  drawing time. The owner has the sketch of both; choosing the map would be a change of its own, with a measurement first.
- Edits (#1580), "Show changes", the animation that opens a photo (#1489), tags of a route. The line "2 more" came with #1614 for climbs; its cut, its line and its frame moved into `RowsEntry`, so places have it too.
- The page of a route or an area. A layout of its own for tablets.

## Capabilities

### New Capabilities

None: `skip_specs`, like the other pages of the native app.

### Modified Capabilities

None.

## Impact

- App only, in `apps/native/src/feed/`: a new folder `place/`, two more fields of an event's entity (`data/event.ts`), a new folder `rows/` and `entry/RowsEntry.tsx` with what it shares with ascents, `PlainEntry` and the page's choice of entry.
- No new message, URL, remote export, mutator, statement or synced table. Tabs of the web app that are already open notice nothing.
