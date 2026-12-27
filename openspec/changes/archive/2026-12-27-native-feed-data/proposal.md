# The native feed's data

## Why

The parts that draw the feed in the app (#1316) are built, but they only show stories. Before the feed page (#1578) can be put together,
the app has to read the feed from the device and save what the reader does there.

## What Changes

- A hook `useFeed` in the app gives the page its entries, newest first, live from the device: the first 50 events, more on request, and the number of events that arrived since the reader last caught up.
- A mapper turns a stored event into what the shared rules for grouping, sentences and cards read, so the app says the same as the web.
- Adding, changing and taking back a reaction goes through the queue the app already has: it shows at once, also offline.
- What the reader saw counts as read, through the same queue.
- The rules around the feed's statement that both apps need (its parameters, whether its answer is whole, what an event hangs under) move from the web app to the shared package. The web app behaves as before.

## Non-goals

- Anything visible: the page is #1578.
- Events below the horizon. The device has the newest 100 of each region for ascents and for other edits. The horizon is the newest of these 100th events: below it a kind of event
  may be missing, so the list stops there, also when the device holds older events of a quieter region. The web asks the server for older ones; the app
  can do the same through `POST /api/app/v1/read`, which is a follow-up issue of its own. Until then the hook says that the list ends there. #1578's "same entries as the web" holds down to the horizon until then.
- Filters, comments, the log of a single place or person, the page of a single event.
- Showing a region's place in the guidebook (the web's crumbs), the drawn paths and topo pictures of places: the cards for places (#1579) add what they need.

## Capabilities

### New Capabilities

None. No screen uses the hook yet, so the change skips specs; the page brings them.

### Modified Capabilities

None.

## Impact

- App: a new folder `src/feed/data`. `FeedEntity` in `src/feed/ascent/entity.ts` stays as it is.
- Shared: `entities/feed/event/read/window.ts`, `entities/feed/event/read/parent.ts` and `entities/guidebook/file/parent.ts`, moved from the web app.
- Web: imports only. No URL, remote export, mutator, synced table or `manifest.id` changes, so tabs that are already open notice nothing.
