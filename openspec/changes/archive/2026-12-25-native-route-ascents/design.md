# Design

The plan is `add-native-app` (decisions 24, 27, 28, 32, 33, 37, 38). This file holds what that plan left open.

## 1. Where the page lives

`routes/[id]/ascents` and `ascents/[id]` exist once under each tab's folder (`app/(tabs)/explore|feed|profile/`), each
file re-exporting one screen. The tabs are plain folders, so the path of a page starts with its tab. `pages/onTab.ts`
turns a web path (`/routes/12/ascents`) into the app's on the tab that shows (`/feed/routes/12/ascents`). An array group `(explore,feed,profile)` would do the same with one file, but needs the tabs
to be groups, which changes every path the app has.

`/explore/routes/...` is not the map (`atMap`), so on iOS an open place's sheet leaves before the page shows and comes
back after it, as decision 14 wants.

`ascents/[id]` reads the ascent's route and replaces itself with the list and `?ascent=<id>`. Unknown once the
region's activity has arrived, it says "Ascent not found".

## 2. Data

One read per screen, from the device (`ascents/ascent.ts`): the route's ascents with the climber's name, and their
files through `FILE_SQL`. A second read gives the route's name, grade and region. The reader's id, grading scale and
memberships are read as the other screens read them.

- Loading: until `region_activity` has synced and the read answered. Placeholder rows through `Row`.
- Not found: `guidebook` synced and no such route.
- `splitAscents` moves to `packages/shared/src/entities/logbook/ascent/list.ts` with its test; the web imports it.

## 3. The row

`ascents/row/AscentRow.tsx`, described by the `guidebook/ascent-row` spec. The screen gives it the reader's grade scale
and units, the note as `Markdown`, and the viewer over the photos of all of the route's ascents.

## 4. Filter

`list/filter.ts`: the five choices with their counts, and the filtered rows. Android: Compose `FilterChip`s in a row
that scrolls sideways, between the bar and the list, so the filter stays in reach. They are there while the page loads and on a route without ascents: nothing may jump. iOS: `Stack.Toolbar.Menu` with a filter icon, filled while a type is chosen; each entry
"Flash (3)", the chosen one checked. On iOS the line under the title names the chosen type: "Flash · 3 of 12".

## 5. What moves

| Change the reader sees                       | How it moves                                                                                                      | Reduced motion        |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------- |
| A row opens or closes                        | The rows below follow it on its spring                                                                            | At once               |
| A second tap during it                       | The spring turns round from where it is                                                                           | -                     |
| The filter changes                           | Rows that stay move to their new place on the same spring; rows that go fade out (150 ms), rows that come fade in | At once               |
| A section goes or comes with the filter      | Its heading fades with its rows                                                                                   | At once               |
| "No ascents yet"                             | Fades in after the rows are gone                                                                                  | Shows at once         |
| An ascent arrives or is deleted by a sync    | As a filter change: fade and the rows make room                                                                   | At once               |
| Placeholders become rows                     | At once: heading and group stand where the first ones will, the rows take their own height                        | Same                  |
| The linked row                               | Scrolled to without animation on arrival; its ground fades from selected to plain after 2 s (600 ms)              | Stays marked, no fade |
| A row becomes the first or last of its group | At once: its corners and line change while the rows around it fade                                                | Same                  |
| A chip is chosen (Android)                   | Material's own                                                                                                    | System's              |
| The filter menu (iOS)                        | The system's                                                                                                      | System's              |
| Press on a row, a name, a button             | The ground or the opacity answers on touch down                                                                   | Same                  |
| Counts in the title line and chips           | Change in place, no motion: numbers that tick would draw the eye from the list                                    | Same                  |

`useLayoutMotion` gives the spring and the fades, the ones the row uses, and leaves them out with reduced motion.

## 6. Differences from the PWA page

| PWA                              | App                                                                  |                       |
| -------------------------------- | -------------------------------------------------------------------- | --------------------- |
| Cards, own ascents framed violet | One rounded group per section, as the system's lists                 | on purpose            |
| Chips on both                    | Chips on Android, a menu on iOS                                      | on purpose            |
| Push ask card above own ascents  | None                                                                 | on purpose (proposal) |
| Review line of a refused edit    | None                                                                 | later, #1315          |
| "Unavailable offline"            | Cannot happen: every ascent of the reader's regions is on the device | on purpose            |
| Counts wait for the first sync   | Counts grow while the first sync runs, with the rows                 | on purpose            |
| Edit, Delete, Report work        | "Not built yet."                                                     | later                 |
| Climber links to the profile     | "Not built yet." (`user-page`)                                       | later                 |

## Risks

- Reanimated's list transitions inside a `FlatList` on Android can leave a row at a wrong height after a quick double
  tap. Checked on the phone; the fallback is `LayoutAnimation`.
- React Native scrolls from code without counting the bars on iOS, so `landing` works out where a linked row goes, between the
  real ends of the content. iOS reports its top bar late, so the row is brought once more then, unless a finger has touched it. On a
  page pushed onto another, iOS adds the bar's inset after that and moves the content with it: a list at its start is left to
  iOS, any other is held in place for a second.
- Android cuts off rows below the end of a list that got shorter before they have moved or faded, so clipping is off
  (`removeClippedSubviews`).
- Rows and chips keep the web's column width on tablets and sideways phones (`ui/column.ts`).
- An open note cannot be selected on Android: React Native takes the touch from text inside a pressable row. The tap anywhere
  on the row is worth more. On iOS holding the note copies it.
