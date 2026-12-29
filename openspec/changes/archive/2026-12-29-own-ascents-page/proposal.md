# Show the person's own ascents on the profile page

## Why

The native profile page shows a name and three numbers, and nothing of what they count. The web profile lists the ascents.
The row (#1810) and the read (#1811) exist. This change puts them on the page.

## What Changes

- Below the numbers on the Profile tab: the signed-in person's own ascents, newest first, under "Recent sessions" and a heading for
  each day, in one list that the numbers scroll away with. It starts with the six latest days and "Show more" adds six, as on the web.
- A row opens in place, several at a time. Its route's name leads to the route, its photos to the viewer, Delete works as on
  a route's page, and Edit opens its form (#1800).
- The viewer pages through the photos of the whole logbook, as on the web. It gets the person instead of a list of photos.
- Without rows the page says why: loading, nothing logged with a way to Explore, not downloaded, or failed with a retry.
- The photos are read together with their ascents, so that those of a deleted ascent do not leave before its row.
- The list of a route's ascents takes its lines from outside, so that both pages share it, its motion included.

Tables read: the same as today. No table, route, remote function or mutator changes, so nothing is client-breaking.

## Non-goals

- The activity calendar, the grade pyramid, projects, first ascents, favorites and other people's profiles.
- The form that Edit opens (#1800) and a refused ascent (#1802).
- A layout of its own for tablets or landscape: the list is one centered column there, like the app's other lists.
- Any change to the look of the row.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `logbook/own-profile`: the list below the numbers, its states and how it behaves when rows come, go and open.
- `logbook/own-ascents`: an ascent and its photos arrive and leave together.

## Impact

`apps/native/src/`: `app/(tabs)/profile/index.tsx`, `ascents/` (the shared list, the logbook's read, the row's actions and their two
callers), `media/open.ts` and `media/viewer/` (the pages of a person), `profile/`, `feed/page/items.ts` (its rule for a day's heading, reused). `apps/native/AGENTS.md`.
