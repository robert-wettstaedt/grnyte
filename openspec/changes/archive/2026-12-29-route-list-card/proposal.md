# A card of routes for the profile's lists, with a way to all of them

## Why

The native profile page will list routes in five places: behind a bar of the grade pyramid, as open and completed projects, as first ascents
and as favorites (#1848, #1849, #1851, #1852). The web draws all five with one component. The native app has rows for routes, but none
that takes a line of its own ("3 sessions"), says how the person climbed the route, or shows only the start of a list.

## What Changes

- A new card for the profile: rows of routes with photo, name, a second line, how the person climbed the route, grade, stars and an arrow. A tap
  opens the route's page. It shows six. With more, its last row "Show all 24" opens a page with all.
- The second line is the place, or what the list says instead.
- While the routes load, the card shows as many placeholder rows as routes will come, as high as those.
- The title of a profile section can hold a control at its end, below the title in large text.
- The rows of the place pages and of "Referenced by" get the same new abilities and look as before.
- "See all" of a route's ascents becomes a shared row. It looks and works as before.
  No screen shows the card yet: it is seen in Storybook. Entity: route, read-only. No table, route, remote function, mutator or `manifest.id`
  changes, so nothing is client-breaking and open tabs are not affected.

## Non-goals

- The reads (#1846, #1850), the sections with their titles and order (#1848, #1849, #1851, #1852), and removing a favorite (#1852).
- The page with all routes of a list (#1863) and the list in the pyramid's sheet (#1848). Both can use the same rows.
- A row that opens in place, as on the web. A tap opens the page, like in every other native list of routes.
- The description and the tags of the web's row: no native row of a route has them. Its "not uploaded" mark is #1865.
- Titles that stay at the top while scrolling (#1864).
- The shared row of #1528.

## Capabilities

### New Capabilities

- `logbook/profile-route-card`: what a card of routes on a climber's profile shows, how it leads to all of them, loads, moves and is read out.

### Modified Capabilities

None. `guidebook/native-place-rows` and `guidebook/native-route-references` keep their requirements.

## Impact

`apps/native/src/`: `profile/` (the card, the section title), `ui/kind/` (the rows and their card), `route/` (the row of a route, its marks, the last row) and
`map/place/list/inside.tsx` (uses the shared part). `apps/native/AGENTS.md`.
