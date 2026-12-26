# The ascents of a route in the app

## Why

The app shows no ascent anywhere. The web lists everyone's ascents of a route on a page of its own
(`routes/[id]/ascents`). #1334 brings that page to the app. It draws the row of the change
`native-ascent-row`.

## What Changes

- A page "Ascents" for one route, pushed on the tab that is showing: the route's name, grade and number of ascents, a
  filter by type, the reader's own ascents under "Your logbook" and everyone else's under "Community".
- Edit and Delete (own ascents, or any as a region admin) and Report (someone else's) say "Not built yet." So does a
  tap on a climber's name.
- A link to one ascent opens the list with that row open and marked.
- The split into own and others' ascents and their order move from the web to the shared package.

## Non-goals

- Logging, editing and deleting an ascent (#1315), reporting one (#1318), a climber's page (#1269's follow-ups).
- The review line of a refused edit: the app cannot edit an ascent yet.
- The push ask card the web shows above the reader's own ascents: the app asks on its profile tab until its inbox
  exists.
- Claiming `/ascents` links from outside the app, and the route page that will lead here (#1333). Until then the list
  opens from a link inside the app and from the debug screen.
- FlashList: #1332 brings it. A route has few ascents.
- Any visible change to the web app.

## Capabilities

### New Capabilities

- `guidebook/route-ascents`: what the app's ascents page lists and how it is filtered.

### Modified Capabilities

None.

## Impact

- `apps/native`: `ascents/` (new), three route files under `app/(tabs)/`, `pages/` (the path of a page on the showing
  tab), `account/reader.ts`, `ui/gaps.ts`, the debug screen gets an entry.
- `packages/shared`: `entities/logbook/ascent/list.ts` (moved from the web), new messages in `en.json` and `de.json`.
- `apps/web`: imports `splitAscents` from the shared package.
- No mutator is called.
- No server table, migration, remote function or route changes. No native build.
