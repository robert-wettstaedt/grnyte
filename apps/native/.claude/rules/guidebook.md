---
paths:
  - 'src/ascents/**'
  - 'src/route/**'
  - 'src/areas/**'
  - 'src/blocks/**'
  - 'src/profile/**'
  - 'src/favorites/**'
  - 'src/feed/**'
  - 'src/inbox/**'
  - 'src/map/place/body/**'
  - 'src/map/explore/results/**'
  - 'src/topo/viewer/**'
---

# Ascents, routes, places, the profile and the feed

- Every list of routes in the guidebook hands its rows `useOwnTypes()`, how the reader did on each, as `type`.
- A route as a row of a `LinkCard` is `routeLink` (`src/route/row/`), and `useRouteRows` (`src/profile/routes/`) reads
  the routes a section lists by their ids. `SeeAllRow` (`src/route/section/`) is the last row of a group that shows
  only some.
- All routes of one of the profile's lists are a `RouteListPage` (`src/profile/routes/list/`) under `/profile/list/<name>`,
  one route file per list: it takes the ids, the list's state and what an empty list says, and reads all rows in one
  go, since a read per stretch left it blank after a fling. A story never hands hundreds of rows to Storybook as
  `args`, which stops the app: it builds them in `render`.
- A row that opens in place is an `OpeningRow` (`src/ascents/row/opening/`).
- The page around `GradeBars` needs a `GestureHandlerRootView` for the slide.
- A 0 may only show once ascents and routes have synced: `useNumbers()` answers each number as a value, on its way or
  unavailable.
- What a section of the profile counts comes from the shared `entities/logbook/ascent/summary/`, which takes
  `countedOf` the logbook's days; the calendar's `dayCounts` takes the days themselves.
- A section below the logbook is a part of the list's footer: hand it to `LogbookList` as one of `sections`, built like
  `useProjectSections` (`src/profile/projects/`), which derives nothing until the whole logbook is read
  (`useLogbook().whole`) and holds its rows while the next ones are read. Each part slides and fades by itself.
- Every list of a profile behaves alike. Loading: the title with placeholder rows once the number of rows is known, nothing
  before. Empty: no section, title included; only the sessions invite. Failed: the title stays over a card that says
  "<List> didn’t load" with "Retry", which stays while it reads again. Not downloaded: no section. More than six rows end in
  "Show all", which opens a page. A list waits for the sessions above it, and shows nothing below their notice of a failure. The project
  sections still leave a failed list out (#2105).
- "First ascents" is `useFirstAscentSection` (`src/profile/routes/firstAscents/`). It does not count over the logbook, so it
  also shows below the invitation of a person without ascents, and it says so when it cannot be read (`shownOf`).
- The order of the projects is `useProjectOrder()`, one for both sections and the page with all of them, and
  `ProjectOrderMenu` is its control (`src/profile/projects/order/`). That page is `ProjectListPage`. A list that counts
  over the whole logbook takes its state from `useLogbook().derived(count)`, never from `state`, which shows a part.
- A hosted SwiftUI control inside a scrolling page takes `ignoreSafeArea="all"`, or it moves down inside its host under a bar.
- `EntryCard` is the card around the whole of a feed entry, so nothing inside has a ground, corners or a margin of its
  own: a row is parted by `RowLine`, and an `OpeningRow` without a `ground` stands in a card.
- Photos, maps and topos run to the edge of what they are in, without corners of their own: in the feed that is the
  card, which cuts them. `feed/rows/photos/sizes.ts` holds the sizes of an entry's photos, and a tile that fills its place
  is a `MediaTile` with `fill`.
- Two changed texts are compared in the open sheet (`changeOf`), never for the list, since that takes time.
