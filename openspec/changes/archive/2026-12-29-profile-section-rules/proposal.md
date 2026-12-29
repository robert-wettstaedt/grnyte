# Share the profile's counting rules and read the routes its sections list

## Why

The native profile page will get a grade pyramid (#1848: a chart of the sent routes per grade), the open and completed projects (#1849) and
an activity calendar (#1854). What they count is decided
by rules in the web app, where the native app cannot import them, and nothing reads a list of routes by their ids yet.

## What Changes

- Four rules move with their tests from `apps/web` to `packages/shared`: a route's one ascent type, the routes per grade, the open and
  completed projects, and the ascents per day. They ask only for the fields they read. The web app imports them from there
  and behaves as before, on the profile, in the route lists and in the claim on a feed card.
- A new native read, `useRouteRows(ids)`: routes by a list of ids, as a row shows them (name, area and block, community grade, stars, the photo
  with the route's line), live from the device, in the order of the ids, without routes that are gone. It says when a photo may still come.
- The native logbook can be handed to the shared rules.

Tables read: `routes`, `blocks`, `areas`, `topos`, `topo_routes`, `files`. No table, route, remote function, mutator or text changes, so
nothing is client-breaking.

## Non-goals

- Anything that shows: the chart (#1844), the row (#1847), the sections (#1848, #1849, #1854).
- First ascents and favorites (#1850). They will use the read.
- `deriveStats`: it stays in the web app, because the native numbers have their own read.
- A change to any rule. A route that was flashed and repeated later still counts as repeated, not as flashed (asked in #1848).
- Other people's profiles, though the read would serve them.

## Capabilities

### New Capabilities

- `logbook/profile-sections`: what the profile's sections count in both apps, and what the native app knows about the routes they list.

### Modified Capabilities

None.

## Impact

`packages/shared/src/entities/logbook/ascent/`, on the web `entities/logbook/ascent/` and `ProfileView.svelte`, on native `src/profile/`,
`src/ascents/logbook/` and `src/sync/read/`.
