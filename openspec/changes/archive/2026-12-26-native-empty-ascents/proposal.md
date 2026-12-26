# The ascents pages say why there is nothing to show

## Why

The list of a route's ascents answers four different situations with one grey line at the top, or with a wrong one: a type
that nobody has yet says "No ascents yet." although the route has others, a read that failed says the same, and without a
connection the placeholders never end. #1588 asks for a clear view for each, with a way on where there is one.

## What Changes

- The list and the link to one ascent use `ContentNotice` (the change `native-empty-states`) in place of the grey line.
- A chosen type without ascents names the type ("No flashes yet") and offers "Show all".
- A page whose data has never reached the device, and cannot now, says "Not downloaded" instead of loading for good.
- A read that fails says so and offers "Retry".
- Nothing is said to be missing while the device still holds the answer from before a sync.
- A route or ascent that is gone says why that may be.
- VoiceOver and TalkBack speak the notice when it appears on the page in front.

## Non-goals

- The map's place, search and climber filter: `native-empty-map`.
- A page of its own for one ascent (#1541).
- A new rule for what counts as offline: the app's own is used.
- The PWA. Its texts stay; new keys are read by the native app only.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `guidebook/route-ascents`: what the page says without rows, per reason.

## Impact

- `apps/native`: `src/ascents/`, one prop of `src/ui/notice/`, and `src/sync/read/` (new), which takes the offline rule
  out of two modules.
- `packages/shared/messages/`: new keys in both languages. None is renamed or removed.
- No table, stream, route, URL, mutator or `manifest.id` changes, so nothing happens to open tabs. No native build.
