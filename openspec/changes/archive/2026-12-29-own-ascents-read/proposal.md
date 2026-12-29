# Read the person's own ascents with their routes from the device

## Why

The native profile page will list the signed-in person's own ascents by day (#1812), in the row that leads with the route
(#1810). The app can only read the ascents of one route so far, without the route's name or place. This change adds the read.

## What Changes

- A new read in `apps/native/src/ascents/logbook/`: every ascent of the signed-in person whose route is on the device, with the
  route's name, grade, stars, area and block, and its photos and videos, live, grouped by day, newest first. It says whether
  the list is loading, empty, not on the device while offline, or failed.
- The rule that groups ascents by day moves from the web app to `packages/shared`, so that both apps follow the same one. It
  also takes over the order within a day that both apps' route pages use already: an ascent that waits to upload comes first,
  then the one logged last. On the web profile the order within a day was not defined before. This is the one change
  that a person can see.
- The native read of photos and videos looks up the uploader in a way that stays fast in a region with many members.

Tables read: `ascents`, `routes`, `blocks`, `areas`, `users`, `files`, `bunny_streams`. No table, route, remote function or
mutator changes, so nothing is client-breaking.

## Non-goals

- The list on the profile page, its headings and its texts (#1812), and any change to the row (#1810).
- Other people's ascents.
- Edit and Delete (#1800, #1801) and a refused ascent (#1802).
- The activity calendar, grade pyramid and projects, which the web derives from the same ascents.

## Capabilities

### New Capabilities

- `logbook/own-ascents`: which of the person's own ascents a list holds, how they are grouped and ordered, and what the
  native app knows about a list that is not there.

### Modified Capabilities

None.

## Impact

`apps/native/src/ascents/`, `apps/native/src/media/files.ts`, `packages/shared/src/entities/logbook/ascent/`, and on the web
`summary/sessions.ts` and the profile that imports it. `CONTEXT.md` loses a wrong mention of `groupSessions`.
