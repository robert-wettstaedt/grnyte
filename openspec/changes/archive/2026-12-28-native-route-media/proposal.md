# Native route page, photos and videos

## Why

The route's page (#1333) ends at the grade opinions. The web shows the route's photos and videos below them: how a climb is done is
often only seen there.

## What Changes

- "Photos & videos" comes last on the page: one strip of tiles 160 points high, newest upload first, with the route's own files and
  those of its ascents. A tap opens the viewer on that file, which pages in the strip's order.
- The strip runs to both edges of the screen, also where the page's column is narrower (tablet, landscape). It starts where the
  column's text starts.
- A route without photos and videos has no section.
- Until the guidebook and everybody's ascents are on the device, the section shows placeholders online and says "not downloaded"
  offline. A failed read says so and offers to try again.

Checked before building by hand: the strip (`MediaGrid`), the read (`FILE_SQL`, `useRead`), the reasons (`missing`, `readNotice`), the
heading and the note (`src/route/section/`), the viewer (`openMedia`) and the heading's message are parts the app has. A strip of
pictures that scrolls sideways is what both guidelines name for this (a horizontal scroll view, Material's carousel). Expo UI has a
carousel on Android only, and it crops pictures to its own widths, so the list stays React Native's `FlatList`. New are the section, the
read and the room beside the column.

## What moves

| Change                                         | Motion                                                        |
| ---------------------------------------------- | ------------------------------------------------------------- |
| The section arrives, or its last file goes     | It fades in or out where it is: nothing stands below it       |
| The files take the placeholders' place         | At once, as in the sections above                             |
| An ascent above it opens or closes             | It slides along; while the page still loads, it moves at once |
| A file is added or removed                     | The tile fades, the others move to their place                |
| A video's picture gives its tile another width | The others move to their place                                |
| A tile is pressed                              | It dims, as every tile of the app                             |
| Previous or next route                         | With the rest of the page                                     |

With reduced motion all of it is at once (`useLayoutMotion`).

## Differences from the web

- Offline the web shows the files it happens to hold, without a word. The app says that they are not downloaded, as the sections above
  it do. Once a device has synced everything it shows the files offline too.
- An editor has no upload tile here yet, so an empty section never shows.

## Capabilities

### New Capabilities

- `guidebook/native-route-media`: a route's photos and videos on its page in the app.

### Modified Capabilities

None.

## Non-goals

- Adding, deleting and reporting media.
- "Referenced by", "Updated", the ways into the page and the forecast (#1493).
- The pictures inside the ascent rows: they stay, although the section shows them again, as on the web.

## Impact

`apps/native/src/route/` and `apps/native/src/media/grid/`. Tables read: `files`, `bunny_streams`, `users`, `ascents`, from the
streams `guidebook`, `media`, `members` and `region_activity`. No table, mutator, message or URL is new.
