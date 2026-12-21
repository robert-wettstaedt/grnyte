# Proposal

## Why

The native app needs three things the web app already has: the rules that turn a stored topo path into a drawn
line, the shape of a push message, and where tapping a notification leads. They sit in the web app today, so the
native app would have to write them again. This change moves them into `@grnyte/shared` before the native topo
viewer and native push start.

## What Changes

- **Topo paths.** Reading a stored path, writing one, and building the line, bracket and end marker from its
  points move to the library as one module.
- **Push message.** The payload type, its check on arrival and the notification tags move. When a push is due
  stays in the web app, because only the server and the web's Undo use those times.
- **Notification types.** The table of what each notification type does (which push switch gates it, whether it
  shows in the inbox, and so on) moves, and so does `pathnameFor`, which picks the page a tap opens.
- **Channels (new).** Android groups notifications into channels a person can mute one by one. A new function
  names the channel for every notification type, the digest, the test push, admin alerts and upload messages.
  Nothing calls it until the native senders exist.
- The design of `add-native-app` is corrected to name the new files.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. What a user sees, what is stored and what is sent stay the same, so the change sets `skip_specs`. The
existing `topo/route-editing`, `topo/topo-order` and `sync/local-inbox` specs must still hold.

## Non-goals

- Any native code: the topo viewer, the APNs and FCM senders, creating the channels on the device.
- A channel field in the push payload. The native senders decide how a channel reaches them.
- The topo editor's state, the order of lines on a photo (`lines/order.ts`), and `mapper.ts` beyond the path
  parser.
- The uploader and the write queues (#1263), and messages and formatting (#1300).
- Any change to copy, stored data, or how a topo or a push looks.

## Impact

- Shared package: new modules under `packages/shared/src/topo/` and `push/`, with their `exports` and `imports`.
- Entity modules: `guidebook/topo`, `feed/notification`, and import lines in `guidebook/route` and `feed/event`.
- Other web files, import lines only: the service worker (`sw.ts`), `schema.ts`, `RouteRow`, the topo editor
  route, and three one-off topo scripts under `infra/db/scripts/migrations/`. One comment in
  `serviceWorkerMessages.ts` names a moved path.
- `schema.ts` changes one import and no table: no migration, and the generated schemas stay as they are.
- No column, mutator, remote function, route, URL or `manifest.id` changes. A tab or service worker from before
  the deploy keeps working, because the push payload is unchanged.
- i18n: no new copy.
- Overlap: #1300, #1364 and this change each add lines to `packages/shared/package.json`; whichever merges later
  rebases. #1263 starts after this one and #1300, because its queue entries import from both.
