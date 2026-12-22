# Proposal

## Why

A write made offline waits on the phone until it is sent. Today the native app sends only while it is open, and says
nothing when the server refuses a write while it is closed. `add-native-app` (design decision 5, the
`notifications/device-notifications` and `sync/offline-writes` deltas) plans the rest. This change builds it.

## What Changes

- **Background sending.** An `expo-background-task` task opens the stored account's database and waits for its queue to
  be sent, whenever the system lets the app run.
- **Refusal notification.** The app passes `createUploader` a `refused` callback. While the app is not on screen it raises
  one notification per refusal, naming what was not saved.
- **Reminder.** Leaving the app with changes queued schedules one notification a day ahead, replacing the one before.
  An empty queue cancels it.
- **Temporary refusal notice.** The app has no notice for a refusal yet, so a notification would open on nothing. A
  temporary one under `src/temp/refusals/` lists refusals until dismissed, as the web's does.
- **Temporary permission button** on the debug screen, until #1282 brings the real prompt.
- New native modules: `expo-notifications`, `expo-background-task`, `expo-task-manager`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. The requirements are those of `add-native-app`, so the change sets `skip_specs`.

## Non-goals

- Asking for the notification permission (#1282), the channel list and its settings (#1283), and routing a tapped
  notification to a screen (#1284). This change raises nothing without the permission.
- German and plural copy in the app: the language runtime is #1301. The new keys exist in both catalogues.
- The pending count and list in the app (`device-notifications`, third requirement), and upload progress (#1296).
