# Proposal

## Why

The native app has no inbox yet. Before its page can be built, the app needs the data that page and the app icon's badge
read and write: the list, the read mark and the unread count, all from the device and offline too. The sentence of a
row is decided in the web app only, so the native app would have to copy that rule.

## What Changes

- The sentence rule of a notification (`notificationView`) moves from the web app to `packages/shared`. The role's label
  is passed in, because each app resolves messages in its own runtime. The PWA's sentences and copy stay the same.
- The unread cap (99) moves beside `UNREAD_SQL` in the shared package.
- The native app reads the inbox from the device (`INBOX_SQL`) and maps each stored notification to the input of the
  inbox row (`InboxRowView`, owned by the row's change).
- The native app marks the inbox read through the device queue (`notifications.markRead` with `upTo`), with the PWA's
  rules, and keeps "unread on arrival" for the visit.
- The native app reads the unread count from the device (`UNREAD_SQL`), capped, as one hook for the page's entry point
  and the badge.
- On iOS the native app sets the app icon's badge from that count when it changes and when the app returns to the
  foreground. On Android it sets none: the launcher's mark follows the shown notifications. It still clears the badge on
  sign-out.

Nothing is client-breaking: no URL, remote function export, mutator name or argument, synced table or `manifest.id`
changes. `caption.ts` is not a `.remote.ts` file.

## Non-goals

- Any screen or visible part of the inbox: the page and its entry point are issue 2029.
- Opening a notification from the system (issue 2030).
- A change to what the server sends or stores, to the `inbox` stream or to the read mark's queue entry.
- The row itself (issue 1284).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sync/local-inbox`: the native app reads the inbox and the unread count from the device by the same rules, marks the
  inbox read through the device queue, and on iOS sets the app icon's badge from the device's count.

## Impact

- `packages/shared/src/entities/feed/notification/`: new `caption.ts` with its test.
- `packages/shared/src/powersync/sql.ts`: `UNREAD_CAP`.
- `apps/web/src/lib/entities/feed/notification/row/caption.ts`: becomes the web's binding of the shared rule to its role
  label; `model/resources.svelte.ts` and the importers of `UNREAD_CAP` read the shared value.
- `apps/native/src/inbox/data/`: new, the reads, the mapper, the visit's rule, the save, the count and the badge.
- `apps/native/src/feed/data/event.ts`: exports the builder of a card's entity, which a notification's row shares.
- `apps/native/src/start/SignedIn.tsx`: mounts the badge. `apps/native/src/stories.test.ts`: lists it as having no look.
- Tables read: `notifications` and the rows it names, from the `inbox`, `guidebook`, `region_activity`, `media` and
  `members` streams. Table written: `notifications.read_at`, through the existing queue entry and mutator.
