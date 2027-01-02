# Proposal

## Why

The native app already holds a reader's notifications, marks them read and draws one of them as a row (#2028, #1284), but
no page shows them, and nothing in the app says that there are new ones. The PWA has both, and the aim is parity.

## What Changes

- A page "Notifications" in the Feed tab: the newest 50 notifications under a heading per day, newest first, with
  placeholders while they load and a notice when there are none, when the read failed, or when they never arrived.
- A bell in the Feed page's header opens it and shows the unread count. While another tab is open, the Feed tab shows a
  dot. Both go once the inbox was read, offline too.
- The offer to turn on notifications (`PushSetup`, its dismissible form) stands above the rows while the system was never
  asked and the offer was not dismissed.
- A press on the thing below a row opens that thing. A press on a ready video's sentence opens the video. A sentence
  that leads to a page the app lacks says so (`notYet`).
- The web's path `/notifications`, once handed to the app, opens the page.

## Non-goals

- Opening a notification from the system, and replacing `notYet` (#2030 and the issues of the missing pages).
- The offer after the first change saved offline (#1917), and the "Notifications" row in the settings (#1271).
- Claiming `/notifications` or any other web link for the app.
- Any change to the PWA, the server, the synced data, or the rules that mark a notification read.

## Capabilities

### New Capabilities

- `interface/native-inbox`: the native inbox page, its states, its way in, and the offer on it.

### Modified Capabilities

- `navigation/native-tabs`: the Feed tab shows a dot for unread notifications while another tab is open.

## Impact

- Code: `apps/native/src/inbox/`, `feed/page/` (its list takes any dated rows), `push/`, `shell/TabItem.tsx`, both tab layouts, the
  Feed page, `+native-intent.ts`, `ui/gaps.ts`.
- Reads: the synced `inbox` stream through `useInbox` and `useUnread`. Writes: `notifications.markRead` through the device
  queue, which `useInbox` does already. No table, mutator, remote function or message key changes.
- No web URL, remote export or `manifest.id` changes, so loaded browser tabs notice nothing. The app gets the new route
  `/feed/notifications`.
