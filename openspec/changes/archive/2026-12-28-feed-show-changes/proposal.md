# Show changes in the native feed

## Why

The app's feed says that something was edited, but not what. The web has "Show changes" for it.

## What Changes

- An entry about an edit has a "Show changes" button as the last row of its box. It opens a sheet with the list: each change with its label, the old value, an arrow and the new value.
- An edit that shows as one line still opens into the entry first, and the button there is a second press. An entry shown in full has the button at once. The list never opens by itself.
- One button per entry, as on the web. In the sheet each place's name stands above its changes. The web does not name them.
- The kinds with a short value: names, dates, years, grades, stars, how an ascent went, temperature, humidity, first ascensionists, tags, roles, moves, merges, a video's source, a removed file.

## Non-goals

- Texts, topos and positions: #1728. Until then a change of these kinds is left out of the list, and an entry with nothing else has no button.
- A change to the web's look, and undoing an edit.

## Capabilities

None: the feed has no spec, and earlier feed changes did the same (`skip_specs`).

## Impact

- `apps/native/src/feed/`: a new folder `change/`, and `RowsEntry`, `PlainEntry`, `PlaceEntry`, `AscentEntry`, `MoreRow` and `viewOf`.
- `packages/shared`: reading a stored name moves here from the web, whose `storedName.ts` calls it. Two new messages.
- No change to the server, the sync, the queue, a URL or a remote function. Nothing is client-breaking.
