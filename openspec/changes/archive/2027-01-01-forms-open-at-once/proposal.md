# Proposal

## Why

An edit form of the native app that is opened right after a save stays empty until the server's copy of the row has
synced, although the device already has the values the person just saved. On a slow connection that is a blank form
with "Loading…". The wait protects one case only: a save the server refused, whose values still stand on the device.

Until its row is read, every form also invents empty values, which nothing tells from a row that really is empty.

## What Changes

- After an **accepted** save, an edit form (area, block, route, ascent) and "Move on the map" open at once with the
  device's values. After a **refused** one they wait for the server's copy, as today. A queued save and a missing row
  behave as today.
- The device remembers which rows a refusal left with refused values, in a new table of its own that is never synced.
- A form without its row has no values, instead of invented empty ones.
- A test opens each form before its row is there.
- The wait is measured in a release build before and after.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sync/offline-edits`: which uploaded edits make the native app's forms wait for the server's copy.
- `interface/native-forms`: a form whose row is not there yet.

## Non-goals

- The fields' own state for "no value yet": #1989, split off because both together went past 40 files.
- Grey bars in place of values, and what a waiting form says: a change of its own. Until then a waiting form looks as
  it does today.
- The web app. Its forms and its topo editor keep waiting after every uploaded edit.
- Settings, and placeholders in the searches for first ascensionists.
- How an open form takes over what others change.

## Impact

- `packages/shared/src/powersync/localTables.ts` (new device table `refused_rows`), `packages/shared/src/queue/`.
- `apps/native/src/forms/` (row, edit, conflict), and the forms in `areas/form`, `blocks/form`, `route/form`,
  `ascents/form`.
- No server table, migration, route, remote function, mutator or sync rule changes. Nothing breaks for loaded tabs: the
  web app opens its device database with one more local table, which it fills and never reads.
