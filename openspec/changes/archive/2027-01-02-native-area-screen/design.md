# Design

## Scope

In: the description, the grades, the count at the list's heading, "Referenced by" and the last change, for an area and
a sector in the place sheet and panel. Out: everything under "Non-goals" in the proposal.

## Options checked before building by hand

| Need                   | Checked                                                                    | Taken                                                                                  |
| ---------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Long text cut short    | SwiftUI `DisclosureGroup`, Compose has no such part, `CollapsibleMarkdown` | `CollapsibleMarkdown`: Markdown is React Native content, a native group cannot hold it |
| Routes per grade       | Swift Charts and Vico through Expo UI (not wrapped), `GradeBars`           | `GradeBars`, as decided for the route page (issue 1844)                                |
| Rows of mentions       | Expo UI list (does not scroll in Android's sheet), `LinkCard`              | `ReferencedBy` over `LinkCard`, as on the route page                                   |
| Rows below a long list | a second list, FlashList's `ListFooterComponent`                           | the footer of the one list the sheet has                                               |

## Data

`SQL.area` in `body/data/details.ts` already reads one row per place. It gains `a.description`, and `detailsOf` keeps
what it throws away today:

- `description: string` ('' for none),
- `grades: ReadonlyMap<number, number>`, the sum of `summaryOf(...).gradeCounts` over the blocks below,
- `typed: boolean`, false for an area whose `type` is null.

`routeCount - sum(grades)` is the ungraded count. No route rows are read: `blocks.grade_counts` holds the counts, as
the map's markers use them. Blocks and parking keep their rows; their new fields are empty.

Mentions and the last change: `REFERENCES_SQL` takes the reference token and the one row to leave out as parameters
already. `referencesParameters` takes a subject (`{ id, type: 'areas' | 'routes' }`) and leaves a route out of its own
mentions. For an area the second parameter is 0, a number no route has: the PWA does not hide an area's mention of
itself, and `null` would hide every route (`nid <> null` is never true). `CREATED_SQL` becomes a
function of the table. The newest event comes from `EVENT_LATEST_AREA_SQL`, which the shared package has.

## Parts

- `route/page/foot/RouteFoot.tsx` becomes `PageFoot`: props `subject` and `onOpen(reference)`. The route page passes
  what it does today (`openPage` and `useShowOnMap`). The sheet passes its own `onOpen`: a place opens in the sheet
  (`open(key)`), a route its page (`goTo`). One component, no copy.
- `route/votes/GradeVotes.tsx` holds the frame a chart stands in: heading, group, bars, note. That frame moves into
  `route/chart/ChartSection.tsx` (new, with a story of its own). Its props: the title, the heading's end, `above` (the
  row of the original grade, which also takes the group's top corners), `loading`, `note`, and the bars' own props. `GradeVotes` keeps the original grade's row and
  uses it; the new `areas/grades/RouteGrades.tsx` uses it too. `RouteGrades` is used by this page only
  and is drawn by a story.
- The heading's end is `VoteCount` (`route/votes/`), which gets its words as a prop: "124 routes graded"
  (`areas_gradedCount`), or the chosen grade's badge and "12 routes" (`routes_routesCount`). It keeps its roll.
  "+3 ungraded" (`areas_ungradedCount`) stands after it in both states, drawn by `RouteGrades`, in one wrapper with
  the count. In German the line is long ("Schwierigkeiten", "124 Routen bewertet", "+3 unbewertet"): as in the PWA
  the graded part is cut short first and the ungraded part stays whole; the title does not break. No second count
  component and no new message key.
- `map/place/body/PlaceBody.tsx` gets a `description` slot below "Belongs to", under the heading "Description" as
  `RouteBody` has it, and a `grades` slot below that. The grades slot is new: `RouteGrades` brings its own heading, and
  `SectionHeading` brings the room above it, so the slot adds none.
- `map/place/list/PlaceList.tsx` gets `foot` (FlashList's `ListFooterComponent`) and `inside.count` at the heading's
  end. The kept scroll position counts rows from the top, so a foot does not change it.
- `CollapsibleMarkdown` gets `ground?: null | string`: the colour its cut text fades into, `null` for no fade. The
  sheet passes the page's colour, and `null` on Apple's glass, where no colour is behind it.
- `GradeBars` needs a `GestureHandlerRootView` around the scrolling page. The sheet's list gets one in `PlacePage`,
  around `PlaceList`, as the rule in `guidebook.md` asks.
- A drag inside a sheet needs a pan that starts at once, or the sheet takes the touch as soon as the finger slants
  (`apps/native/AGENTS.md`, "Facts that cost time once"). `GradeThumb` starts at once and never gives way, which a
  chart cannot do: an up or down drag on it has to scroll the page (`guidebook/native-grade-chart`). `GradeBars`
  waits for 8 points sideways and fails on 8 points up or down (`SLOP`). Task 3.4 tries that in the sheet on both
  systems first. If the sheet wins, the fallback is new and has no model in the app: a smaller sideways threshold
  with the same up and down limit, tried first, and a pan with manual activation that decides by the first move's
  direction second. Whichever is taken, 3.4 checks three things in the sheet: a sideways slide chooses, an up or down
  drag from the chart scrolls the list or moves the sheet, and a tap still chooses. If no pan does all three, the
  slide in the sheet becomes a question for the owner, and a tap stays the way to choose.
- `markdown/`: a link to `/areas/<id>` or `/blocks/<id>` is pushed as a page the app does not have, and the not-found
  page goes straight back. The same fault is on every page that draws `Markdown`: the route page, the feed and the
  ascent rows. It is fixed once: `markdown/LinkOpeners.ts` (new) is a context of `{ page(path), place(key) }`.
  `PlacesProvider` (`map/place/places.tsx`), which wraps every signed-in screen, provides the default: `place` shows it
  on the map as `useShowOnMap` does, `page` is `openPage`. The sheet overrides both with its own `onOpen`: `open(key)`
  for a place and `goTo` for a route, because a page pushed over the sheet would be a modal (`map/place/turn.ts`).
  `openLink` stays a plain function and takes the openers as an argument. `span` in `inline.tsx` is a plain function
  too and reads no context: the openers travel in `Look`, which `useMarkdownLook` fills and `Block.tsx` and
  `MarkdownText.tsx` pass on field by field.
- The foot is keyed by the place, as the body is: Android keeps one `PlacePage` for every place.
- The grade list and the reader's scale are read apart from the place (`useGradeScale`, `undefined` while they load).
  Until both are there the chart shows its placeholder (`loading`), as the route page's does.
- A place whose routes all lack a grade has no bar. "No routes yet." stands only for `routeCount === 0`; with routes
  and no grade the heading shows "0 routes graded" and "+5 ungraded", and the group is left out.

## Look

The sections of the route page, in the place sheet: plain text under "Description", the chart in a group under
"Grades", rows in a card under "Referenced by", one muted line at the end.

- **Effort:** small. **Deviation:** none. Every part is one the owner has decided on for the route page
  (issues 1333, 1844, 1732).
- **Alternatives:** (a) the description in a card like the rows: more weight than the text has, and it differs from
  the route page. (b) the chart above the description: the PWA has the text first. (c) mentions and last change on a
  page of their own behind a row: hides what the PWA shows, for two short parts.
- **Recommended and taken** (the owner is away, and it stays within the guidelines and Expo UI): as described.

### Guidelines

| Page                                                                                                            | What it says on this                                                                                                                  | Follows or differs                                               |
| --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| [Apple: Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)                           | A sheet that resizes shows the most relevant at half height, and more on scroll or pull                                               | Follows: header, distance and actions first, reading parts below |
| [Apple: Disclosure controls](https://developer.apple.com/design/human-interface-guidelines/disclosure-controls) | Hide details until they matter, open in place, the control close to what it opens, one per view                                       | Follows: one "Show more" right below the text                    |
| [Apple: Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)       | Short text in rows, groups with headers                                                                                               | Follows: headed groups; the long text is not a row               |
| [Apple: Charting data](https://developer.apple.com/design/human-interface-guidelines/charting-data)             | Common chart kinds, small and simple, a title that says what it shows, names for screen readers                                       | Follows: bars, "Grades", each bar read out with its count        |
| [Material 3: Bottom sheets](https://m3.material.io/components/bottom-sheets/guidelines)                         | A standard sheet may hold content that goes on below the screen, "such as location information over a map"; lists and dividers inside | Follows                                                          |
| [NN/g: Defer secondary content](https://www.nngroup.com/articles/defer-secondary-content-for-mobile/)           | The first screen holds only the most needed, the rest comes after or behind a step                                                    | Follows: text cut short, mentions and last change at the end     |

Said nothing on this: [NN/g: Reading content on mobile](https://www.nngroup.com/articles/mobile-content/). Not
opened: Material's list guidelines and Android's own sheet page (the address no longer exists). How other apps order a
place's card was looked up for the action row (`findings.md`, "Actions of a place"); no app was opened again for the
order of the reading parts, because the order is the PWA's by the plan's decision 33.

### Differences from the PWA, for these sections

| Difference                                                                                                       | State                                                           |
| ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| "Belongs to" row in place of the breadcrumb in the header                                                        | on purpose, decided (issue 1732)                                |
| The description has a heading, "Description"                                                                     | on purpose, as on the route page; a question for the first look |
| The chart is `GradeBars`: tap or slide chooses, under four grades bars in place of chips                         | on purpose, decided (issue 1844)                                |
| The count line reads "124 routes graded" with "+3 ungraded" after it, the PWA's keys                             | same                                                            |
| A chosen bar shows the grade as its badge, not as text                                                           | on purpose (a grade is always its badge)                        |
| The chart does not follow the map's filter yet                                                                   | open, its own issue                                             |
| Rows of areas and blocks are the sheet's rows, without ring, description or routes                               | open, their own issues                                          |
| "Referenced by" rows show a topo and what a block or route lies in                                               | on purpose, as on the route page                                |
| The last change is text and opens nothing (the PWA opens the change log)                                         | on purpose until the log has a page (`audit-log` gap)           |
| The chart's placeholder shows only until the grades and the scale are read: the counts come with the place's row | on purpose                                                      |

## Motion

Every state change a person can see in these sections:

| Change                                                          | How it moves                                                                                                                                                                                                 |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| "Show more" and "Show less"                                     | The text's height jumps, as it does on the story today. A spring on a height that holds Markdown relays out every frame; the page below is a list that FlashList places. Left as is, named in the first look |
| A bar is chosen or let go                                       | `GradeBars`' own: the other bars dim, the number and the grade appear, decided in issue 1844                                                                                                                 |
| The count at the heading's end changes with the chosen bar      | Rolls up or down (`useRoll`), jumps with reduced motion                                                                                                                                                      |
| The counts change while the page is open (a sync)               | Bars take their new height with `GradeBars`' own motion, the count rolls                                                                                                                                     |
| "Referenced by" appears or goes, the last change is another one | Fade and layout spring of `useLayoutMotion`, as on the route page; jumps with reduced motion                                                                                                                 |
| The description arrives or changes through a sync               | No motion: it comes with the place's row, before the page shows                                                                                                                                              |
| The place is replaced by another one in the sheet               | The sheet's own page change, unchanged                                                                                                                                                                       |

## Risks

- FlashList and a footer that grows (mentions arrive late): the footer is below every row, so nothing above moves.
- The place's row changes for every block's `grade_counts` change, as it does today for the count.
- `CollapsibleMarkdown` measures its text once it is laid out. On a first open nothing holds the header's height
  (`room.row.head` does so only on a return visit), so rows could move once when the text is measured. Task 3.3 checks
  on both systems that the rows do not move after they show; if they do, the list stays hidden until the text is
  laid out.

## Tests first

Node tests, each seen red once:

- `details.test.ts`: an area's description; the grades of blocks in the area and in an area below it, summed; a block
  with ungraded routes counts in `routeCount` only; `typed` false for an area without a type.
- `references.test.ts`: an area mentioned by an area, a block and a route is found by `!areas:7!`, and `!areas:71!`
  is not; the route's own case stays.
- `updated.test.ts`: the creator of an area without events.
- `markdown/text/spans/openLink.test.ts`: a link to an area and to a block calls `place` with `area-7` and `block-3`,
  a link to a route calls `page` with its path, and an outside link still opens the system's handler.
- `details.test.ts` also: a sector whose routes all lack a grade has `routeCount` 5 and no grades.
- `inside.test.ts`: the count of areas and of blocks, none for a block's routes.

Components have no runner: `RouteGrades` and the new `PlaceBody` states get stories, checked on the simulator and the
phone.

## Removable code

- `GradeVotes`' inline frame goes into `ChartSection`, so the chart frame exists once.
- `RouteFoot` is renamed, not copied.
- `VoteCount` serves both charts: no second count component.
- The comment "What a place shows until its own page is built" on `Details` goes.
