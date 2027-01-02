---
paths:
  - 'src/ascents/**'
  - 'src/route/**'
  - 'src/areas/**'
  - 'src/blocks/**'
  - 'src/profile/**'
  - 'src/person/**'
  - 'src/favorites/**'
  - 'src/feed/**'
  - 'src/inbox/**'
  - 'src/map/place/body/**'
  - 'src/map/explore/results/**'
  - 'src/topo/viewer/**'
---

# Ascents, routes, places, the profile and the feed

- Every list of routes in the guidebook hands its rows `useOwnTypes()`, how the reader did on each, as `type`. The
  one exception is a climber's project lists, which show how that climber did: `typesOf` the days of their logbook.
- A climber's page is `/users/<id>` on every tab (`src/person/`). `ProfileBody` is the profile of one account, for the
  Profile tab too, and `PersonGate` finds the account behind an id. While it looks, the page gets the account
  `NOBODY` (`src/account/`), for which `useLogbook` and `useNumbers` answer as still loading, so nothing of the reader
  appears under another name. A new read by account does the same.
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
