# Shared event types

## Why

The feed rules that the app will share (#1316) read what an event is about, its reactions and the claim an ascent
earned. These small parts have many importers of their own. They move before the rules, because together they would pass
40 files.

## What Changes

- `packages/shared/src/entities/feed/event/object.ts`: the six kinds of object, `objectOf`, `isAscentEvent`,
  `FIELD_EDIT_OBJECT_TYPES`.
- `packages/shared/src/entities/feed/reaction/chips.ts`: one person's emoji, the counted chips, `reactionChips`,
  `withOwnEmoji`, the quick five.
- `packages/shared/src/entities/logbook/ascent/accolade.ts`: the type `Accolade` and `parseAccolade`.
- The web imports them from there. Nothing on screen changes.

## Non-goals

- The grouping, the sentences and the cards: `shared-feed-rules`, the next pull request of #1573.
- Deriving an accolade from the climber's history. That runs on the server only.
- Comments, and any screen in the app.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None: no behaviour changes, so the change skips specs.

## Impact

- Entity modules on the web: `feed/event`, `feed/reaction`, `feed/notification`, `logbook/ascent`, and the entity row in
  `components/display/entity`. About 33 files, not counting tests and stories.
- No URL, remote function, mutator or table changes, so an open tab notices nothing across the deploy.
- Follows `shared-event-metadata`.
