# Shared event metadata

## Why

The app's feed needs the web's rules for what a card says (#1573). Those rules read three stored text formats: a pin, a
topo change and what a deletion took with it. The formats move first, because the whole move would pass 40 files.

## What Changes

- `packages/shared` gets the readers and writers of the three formats, with their tests:
  - `geo/coords.ts`, from `apps/web/src/lib/map/locate/coords.ts`
  - `entities/guidebook/topo/change.ts`, from `apps/web/src/lib/entities/guidebook/topo/editor/change.ts`
  - `entities/feed/event/metadata.ts`, from `apps/web/src/lib/entities/feed/event/card/text/metadata.ts`
- The web's server code, feed and scripts import them from there. What is stored and shown does not change.

## Non-goals

- The grouping and wording rules: `shared-feed-rules`, the last pull request of #1573, after `shared-event-types`.
- Any change to a format. Stored rows are read as before.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None: no behaviour changes, so the change skips specs.

## Impact

- Entity modules on the web: `feed/event`, `guidebook/area`, `guidebook/block`, `guidebook/topo`, `logbook/ascent`, two
  database scripts. About 15 files, not counting tests.
- No URL, remote function, mutator or table changes, so an open tab notices nothing across the deploy.
