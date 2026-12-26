# Shared feed rules

## Why

The app shows the same feed as the web (#1316). What belongs on one card and which sentence it speaks is decided by about
2,000 lines of plain rules in the web app. A copy in the app would drift, and a drift is a wrong sentence, not an error.

## What Changes

- `packages/shared/src/entities/feed/event/` holds the grouping, the sentence catalogue and the card built from them,
  beside what `shared-event-types` moved there.
- The rules return message keys with their parameters, as today. Each app resolves them in its own language runtime.
- The web imports them from there. What its feed, its push digest and its notifications say does not change.

## Non-goals

- The web's mapper from query rows. The app writes its own with the data piece (#1577).
- "Show changes", the before and after of an edit. Its rules stay on the web.
- Any new rule or sentence, and any screen in the app.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None: no behaviour changes, so the change skips specs.

## Impact

- Entity modules on the web: `feed/event`, `feed/reaction`, `feed/notification`, `guidebook/file` (the word for a photo or
  a video), the entity row in `components/display/entity`, and the route `/events/[id]`. About 31 files, not counting
  tests and stories.
- No URL, remote function, mutator or table changes, so an open tab notices nothing across the deploy.
- Follows `shared-event-types`. The last pull request of #1573.
