# Proposal

## Why

A write made offline is kept on the device and sent later. The native app must keep, show and send such writes
exactly as the web app does, or the two would disagree about what a person saved. That code sits in the web app
today. This change moves it into `@grnyte/shared` before the native app is built on it, together with the rules
for which photos and videos may be uploaded.

## What Changes

- **The queue.** The uploader, the function that queues a write, and the helpers every entry shares move to the library.
- **Ten entries.** The library gets its own `sharedQueueable` table with the ascent, notification, comment, emoji and favorite
  mutators, their argument schemas, and the code that shows such a write on the device at once. The issue names ascents,
  notifications and reactions; favorites are added because saving is a write the first native screens make.
- **The guidebook entries stay.** The table has grown to 33 mutators since the issue was written. The other 23 add,
  edit, move, merge and delete areas, blocks, routes and topos. The native app writes only one of them so far, a new
  block from the map (#1292), which moves that entry then. The rest wait for its editors. They stay in the web app, whose
  table is the library's plus these.
- **Names.** The library cannot translate, so a refusal's subject comes out of the queue with its stored name. The web
  app turns an empty one into "Unnamed" or "Block 3", as it does now, one step later.
- **`refused` (new).** `createUploader` takes an optional callback for a write that ended refused. The native app will
  raise a notification from it. The web app passes none.
- **Upload limits.** The size limits, the accepted file types and the check that refuses a file move to the library.
- `add-native-app` is corrected to name the new files.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. What a person sees, what a device stores and what is sent stay the same, so the change sets `skip_specs`.
`sync/offline-writes` must still hold.

## Non-goals

- Any native code, and the notification itself.
- The area, block, route and topo entries, their schemas, and the device's move and merge code.
- The Undo helpers (`undo.ts`), the sign-out count kept in `localStorage`, and the send function (`deliver`). They stay in
  the web app.
- The schemas only the server or a web form reads: restores, parking, removals, files, regions, accounts.
- `write()`, the server mutators, and which writes are queueable.
- The staging bucket, its paths, the video source rules, and the file size text.
- Translating or changing any copy.
- Fixing the refusal notice that is lost when the app closes at the wrong moment: a bug of today's queue, listed in
  `tasks.md` under Discovered.

## Impact

- Shared package: new folders `forms/`, `queue/`, `entities/` and `upload/`. New dependency `zod`, and `@powersync/node` for
  tests. Both are already installed for the web app, in the same versions.
- Entity modules: `logbook/ascent` and `favorite`, `feed/reaction` and `notification`, `device`, `ref`, and
  `guidebook/file`. The other `guidebook` modules change import lines only.
- Other web code: `components/forms`, `sync/powersync`, `sync/write`, `ui/connectivity`, and the topo editor route.
- **Already loaded tabs and queued writes:** nothing changes for them. No mutator, argument, remote function, route,
  stored column, `localStorage` key or `manifest.id` is renamed or reshaped, and no `.remote.ts` file moves. A write
  queued before the deploy is sent and checked as before. Design decision 7 says how that is proved.
- No schema change, no backfill, no new copy.
- Overlap: no open branch touches the queue.
