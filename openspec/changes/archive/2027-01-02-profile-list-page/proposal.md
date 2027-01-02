# A page with all routes of a list on the native profile

## Why

A list of routes on the native profile shows its first six routes in a card, whose last row "Show all 24" leads to a page with all of them (#1847, the
owner's choice). That page does not exist yet, and the sections that bring the lists (#1849, #1851, #1852) need it.

## What Changes

- A page in the profile tab's stack that lists all routes of one list, in the list's order, as the rows of the card: photo, name, second line, how the
  reader did, grade, stars. A tap opens the route's page, and the way back returns to the same place in the list.
- It is a FlashList, as a list can have hundreds of routes. It draws only the rows near the screen and reads all of them in one go (`useRouteRows`).
- Above the rows a line says how many routes there are, with room at its end for the control a list has in its title (the order of the projects).
- Loading, not downloaded, a failed read, and a list that becomes empty while the page is open.
- Two routes of the app: `/profile/list/first-ascents` and `/profile/list/favorites`. The two lists of projects add theirs with #1849, which brings
  their read, their order and the control.
- Three new texts, in English and German, for a list without routes.

Nothing here changes a URL of the web app, a remote function, a mutator, a synced table or `manifest.id`. No open tab or installed build is affected.

## Capabilities

### New Capabilities

- `logbook/profile-route-list-page`: the page with all routes of one of a climber's lists in the native app: what it shows, how it loads, moves and is
  read out.

### Modified Capabilities

None. The card's requirement "leads to all of them" stays as it is: this is the page it leads to.

## Non-goals

- The sections and their "Show all" rows (#1849, #1851, #1852), the card (#1847) and the reads (#1846, #1850).
- The projects' read, their order and its control (#1849). The page only has the room for a control.
- Removing a favorite from the page (#1852).
- Search or filters on the page.
- The logbook's page with all ascents (#1894), and the grade pyramid's routes (#1848). Both can use the parts of this page.
- Other people's profiles.

## Impact

- Routes of the app: `apps/native/src/app/(tabs)/profile/list/first-ascents.tsx` and `favorites.tsx`, new.
- Modules: `apps/native/src/profile/routes/list/`, new. `profile/routes/RouteCard.tsx` shares its placeholder row with the page.
  `map/place/list/` is used as it is (`cellsOf`, `PlaceCell`, `useArrivals`, `useSlide`).
- Reads: `useFirstAscents`, `useFavorites`, `useRouteRows`, `useOwnTypes`, all existing. Tables read on the device: `routes`, `blocks`, `areas`,
  `topos`, `favorites`, `first_ascensionists`, `routes_to_first_ascensionists`, `ascents`. Nothing is written.
- Copy: `profile_noFavoriteRoutes`, `profile_noFavoriteRoutesBody`, `profile_noFirstAscentsBody` in `packages/shared/messages/`.
- `favorites/useFavorites.ts` gets a state for its routes alone.
