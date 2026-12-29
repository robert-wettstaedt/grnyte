# Read the person's first ascents and favorites from the device

## Why

The native profile page will get the sections "First ascents" (#1851) and "Favorites" (#1852). Nothing in the native app reads what they
list yet, though all of it is on the device.

## What Changes

- A new native read, `useFirstAscents()`: the routes of every first ascensionist linked to the signed-in person, each with its year,
  latest year first and routes without a year last.
- A new native read, `useFavorites()`: the signed-in person's favorites as three lists, newest first. Blocks come with name, place and
  photo, areas and sectors with name and place, routes as ids. Only what is still there is in a list. All favorites, also those whose
  object is gone, come beside them for "Remove all".
- Both are live, work offline, and say whether a list is empty, loading, not on the device or failed. A section gives the route ids it
  shows to the existing `useRouteRows`, which reads name, place, grade, stars and photo.

Tables read: `users`, `first_ascensionists`, `routes_to_first_ascensionists`, `routes`, `favorites`, `blocks`, `areas`, `topos`, `files`.
No table, stream, route, remote function, mutator or text changes, so nothing is client-breaking. No file of the web app changes.

## Non-goals

- Anything that shows: the sections (#1851, #1852). Removing a favorite is part of #1852 and has its write already (`saveFavorite`).
- Telling a person without a linked first ascensionist from a linked one without routes. The web app says "No first ascents yet" to the
  second; whether the native one does is asked in #1851.
- The first ascensionist's name below the username (#1563).
- The web app's order of favorites, which is by id for routes and by name for blocks and areas.
- Other people's profiles.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `logbook/profile-sections`: gains what the native app knows about a climber's first ascents and favorites.

## Impact

`apps/native/src/profile/routes/`, a new folder `apps/native/src/favorites/`, and `apps/native/AGENTS.md`.
