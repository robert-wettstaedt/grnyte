# Design

## Context

- `route/row/RouteMarks.tsx` draws the marks at the end of a route's row: `TypeBadge` for its optional `type`, `GradeTag` and
  `Stars`. `route/row/routeLink.tsx` builds the row of a card from it and says the type before the grade. A block's list takes
  `routeLink`, a search result (`ResultRow`) takes `RouteMarks` itself, and the topo's row (`TopoRouteRow`) has a `GradePill` of its
  own and no stars.
- `OWN_ASCENTS_SQL` in `map/explore/match/matches.ts` reads the reader's ascents for the map's filter, by the account's id.
  It is a synced stream (`region_activity`) on the device. A queued ascent is a row of the same table from the moment it is stored.
- `watchOnce` (`markdown/names/watchOnce.ts`) keeps one watch per open database and statement, so the next page has the answer
  in its first render. The grades and the grade scale use it.

## Decisions

**One watch for the app, not a query per list.** `ascents/own/useOwnTypes.ts` answers a `ReadonlyMap<number, AscentType>` through
`watchOnce`. With a `useQuery` in each list the rows of a block would show first and their icons a moment later, on every
opening. The map is the `types` that `cardLink` already takes, so the lists pass `types?.get(id)` on.

`watchOnce` hands its data to `useSyncExternalStore`, and the map is built from it afterwards: one built in the snapshot
would be new each time and draw without end.

**The statement moves to `ascents/own/ownTypes.ts`**, beside `ownTypesOf(rows)`, which applies the shared `ascentStatusByRoute`.
`useMatches` and `matches.test.ts` import the statement from there. A type the app does not know counts as an attempt, as
`toAscent` in `ascents/ascent.ts` reads it for the route's page.

**`watchOnce` hands out new data only when a row changed.** Its watch gets `changedRows()` from
`@grnyte/shared/powersync/rows`, the comparator the PWA's reads use. Without it every write to `ascents`, other climbers'
included, would draw all lists again. It needs no option: the grades and the scale, its other readers, are small.

**The fade is one small component, `route/row/TypeMark.tsx`**, used by `RouteMarks` and `TopoRouteRow`: a `LayoutAnimationConfig` with
`skipEntering` and `skipExiting` around a view keyed by the type, as in `CoordinatesRow` and `RowPicture`. It takes `SWAP` from
`ui/motion/useLayoutMotion.ts`, the app's fade for an icon that takes another's place. A row out of reach is built anew by the list
(`PlaceCell` is keyed by the route), and `skipEntering` keeps its icon from fading in then. Unlike in those two, its box has no fixed size: when the
icon leaves, the box shrinks towards the grade. The recordings on both systems show that the fading icon stays where it stood and
does not cross the grade.

**The icon is as high as the grade beside it**, at every text size: both take their size from `useGradeSize(grows)`. At
different heights on one line the two looked noisy. `RouteMarks` draws its grade as a `GradePill`, whose height is a plain number
on both systems. Alone, at the start of a logbook or feed row, the icon keeps its size.

**The icon has a solid ground in every route row**, the page's background. Its own ground is see-through, and in light mode it was
hard to see on the grey and the selected row of a topo, and on the glass of a sheet over the map.

**System and library options.** An icon with a colored ground at the end of a row has no counterpart in Expo UI, and the rows
are the app's own already. `TypeBadge` is the app's icon for an ascent everywhere, so nothing new is drawn.

**Guidelines.** No deviation from the pages opened:

| Page                                                                                                      | What it says                                                                                                      | Here                                                     |
| --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Apple, [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | Keep a row's text short and readable, choose a row style that fits the information. Nothing on icons for a status | The icon takes no word of the row away                   |
| Material 3, [Lists](https://m3.material.io/components/lists/guidelines)                                   | "A trailing icon shows an item's status". It is not interactive and stands at the same place in each row          | At the end of the row, before the grade, not interactive |

## What a person can see change

| Change                                                                            | Motion                                                                                                                   |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| The icon comes, goes, or becomes another                                          | Fades where it stands (0.2 s in, 0.15 s out), with reduced motion too: nothing moves                                     |
| The name has less or more room for it                                             | At once. The grade and the stars stand at the end of the row and stay                                                    |
| In large text the marks start at the left, so the grade moves by the icon's width | At once: a view that animates its place in every row would cost each long list, for a change that is hardly ever in view |
| The first answer after the app starts                                             | The icons fade in once, if a list is already open then                                                                   |

## Differences from the PWA

- The PWA changes the icon without a fade.
- A topo's row has no stars and no tags in the native app, as before.

## Risks / Trade-offs

- [A long list gets one more view per logged route] → compared in a release build on an Android phone, 200 rows, four runs each:
  18.7 % slow frames without the icon's code, 18.6 % with an icon on every row.
- [`created_by` has no index, so each change to `ascents` reads the table once] → the filter reads it the same way, and one
  watch replaces a read per list.
