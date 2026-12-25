# Proposal

## Why

A parking spot opens in the app's map sheet with its actions, but its coordinates can only be read, not copied. The web
app copies them with a tap (`add-native-app`, decision 27 and 33).

## What Changes

- A coordinates row in a parking spot's body, below its actions. A tap copies them: the copy icon turns into a check
  mark for a moment, with a light haptic.
- The header of a parking spot shows its name only. The coordinates leave the header's fact line, so that they stand
  once.
- `/parking` joins `APP_LINK_PREFIXES`, now that the app can show it.
- The app gets `expo-clipboard`, a native module, so the change needs a native build.

Directions as the wide main button, Show on map, Share, the distance line and "Parking not found" exist already.

## Non-goals

- Deleting a parking spot (More menu, admins): the app has no online write and no Undo of a deletion yet (#1500), and
  no screen draws the More menu. Issue #1557.
- Opening a web link in the app, on both systems: #1309 builds it for every kind of place at once. The app declares no
  Android intent filter and no associated domain yet, so there is none to extend here.
- A layout of its own for tablets and landscape: the place's panel and side card hold the row like any other.
- Copying from other places than a parking spot.
- A Maestro flow (`add-native-app`, decision 38): the repository has none yet. Issue #1558 sets them up for all places.

## Capabilities

### New Capabilities

- `guidebook/native-parking`: the coordinates of a parking spot in the native app.

### Modified Capabilities

None in the main specs. `auth/app-links`, `guidebook/native-screens` and `navigation/map-sheet` are deltas of the open change `add-native-app`: the
first names parking already, the other two are amended there (the header of a parking spot).

## Impact

- `apps/native/src/map/place/body/`, `apps/native/src/handoff/`, `apps/native/src/feedback/`, `apps/native/package.json`,
  `package-lock.json`, `packages/shared/messages/`, `apps/web/src/lib/auth/app/contract/constants.ts` and the link file's
  test, `apps/native/AGENTS.md` and `add-native-app`.
- The Apple link file claims `/parking` with the next deployment. No released app build has the associated domain, so no
  link changes where it opens. No route, table, remote function, mutator or synced shape changes. Nothing here is
  client-breaking.
