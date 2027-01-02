# Design

Native paths are under `apps/native/src/`. The page reads synced tables on the device; its only write is the existing delete of an ascent. No
schema change.

## 1. What exists and is used

| Piece                                                      | Use here                                                                              |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `useLogbook`                                               | The days and their state, as on the profile. Not changed                              |
| `dayItems` (`ascents/logbook/page/days.ts`)                | The lines of the list: each day's heading, then its ascents. All days in place of six |
| `LogbookRow`, `useAscentRow`                               | The row and what it does: open, route, photos, edit, delete. Not changed              |
| `AscentList`                                               | The page while it has no rows: placeholders and the notices. Not changed              |
| `noticeOf` (`ascents/logbook/page/notice.ts`)              | Why no days show, in the profile's words                                              |
| `SeeAllRow` (`route/section/`)                             | The row "Show all 200" on the profile                                                 |
| `PlaceCell`, `useArrivals`, `useSlide` (`map/place/list/`) | The cell of a FlashList row, and the motion of rows that come, go and move            |
| FlashList (`@shopify/flash-list`, installed)               | The long list, as `apps/native/AGENTS.md` asks for one that can get long              |
| Expo Router's native stack of the profile tab              | The way in and back; it keeps the page, so "back" finds the list where it was         |

Options checked before building by hand:

- `AscentList` with all days (a `FlatList`): no new code, but the rule for long lists refuses it, and the issue asks for a FlashList. 66 days lost
  10 to 16 % of the frames in a release build (#1812).
- An Expo UI list: it draws every row at once, so it is for short lists only.
- `RouteListPage` of #1863 and #2092: its frame is reused in shape (count line, placeholders, notice), not as a component: its rows are links
  to routes in one card, ours are ascents that open in place under day headings.

## 2. The parts

- `ascents/logbook/page/all/SessionRows.tsx`: the FlashList, drawn by `SessionList` once there are rows. It takes the lines of `dayItems`, the number of ascents or none yet, `bottom` and `rowOf`, and
  draws a heading or a row per line inside `PlaceCell`. A row's `first` and `last` are part of its line already.
- `ascents/logbook/page/all/SessionListPage.tsx`: reads `useLogbook` and draws `SessionList`, which draws `SessionRows` (it holds which rows are open) or
  `AscentList` while the state is not `rows` (placeholders or a notice). It hands the rows `onRoute`, as the profile does.
- `app/(tabs)/profile/list/sessions.tsx`: one line.
- `map/place/list/PlaceCell.tsx`: `CellsContext` carries the `keys` of the rows in place of the cells, and `slides`, which turns the slide on while
  a row opens or closes. `PlaceList` and `RouteList` hand `keys`.
- `ascents/logbook/page/LogbookList.tsx`: no `count` state. The footer starts with `SeeAllRow` when there are more than six days,
  under a fixed key and with `leaves`, so that it fades out when it goes. `MoreDays.tsx` goes.
- `route/section/SeeAllRow.tsx`: a prop `alone` for a row that is a group by itself (round corners above too), with the group's margin.
- `app/(tabs)/profile/index.tsx`: `onAll` pushes `/profile/list/sessions`.

## 3. States

The page takes `useLogbook().state`, the state of the days themselves: days that are there show whatever else is missing, as on the profile.

| The logbook                                      | The page shows                                                         |
| ------------------------------------------------ | ---------------------------------------------------------------------- |
| Whole, with days                                 | "200 ascents", then every day under its heading                        |
| Has days, the rest on its way                    | A placeholder for the count, then the days that are there              |
| Has days, the rest cannot come (offline, failed) | The days that are there, without a count                               |
| On its way, no day there yet                     | A placeholder heading and placeholder rows (`AscentList`)              |
| Read and empty                                   | "No ascents yet" with the way to the map (the invite is the profile's) |
| Offline and never downloaded                     | "Not downloaded"                                                       |
| Cannot be read                                   | The error with "Retry"                                                 |

A notice fills the page below the title "Sessions", which says what failed.

The number counts ascents (`ascents_count`), not sessions: in `CONTEXT.md` a session is a climber, a route and a day, so the days are not
sessions, and two rows on one route and day are one session. It is a count over the whole logbook, so the page takes it from
`useLogbook().derived(count)`: the number once that says `rows`, a placeholder while it says `loading`, and no count line when it says
`notDownloaded` or `failed`, since a placeholder would wait for a number that cannot come. The row on the profile says "Show all"
(`ascents_showAll`) until `whole`. While the page loads, `AscentList` gets the count's placeholder as its `header`, so the first heading does not
move when the days arrive.

## 4. Look

The look in a sentence: the profile's days and rows as they are, all of them on a page of their own, under a muted line that counts the ascents;
on the profile one more row in the look of the other lists' "Show all".

- Effort: medium (the long list and its motion). Deviation from the guidelines and Expo UI: none.
- The row on the profile: `SeeAllRow` as a group of its own below the sixth day, "Show all 200".
- Alternatives:
  - "Show all" at the end of the title "Recent sessions" (small, none): the App Store's place for it, but every other list of the profile has it
    as the last row, and the title's end holds the order's menu in the project sections.
  - The row as the last row of the sixth day's card (small, some): it would look like a part of that day.
  - The page as one card per month in place of per day (medium, some): fewer headings, but not what the profile shows.
- Chosen for an owner who is away: the row as a group of its own, which stays within the guidelines. The first look on an iPhone and an Android phone goes to the owner
  before the review of the code.

Differences from the web app, for the first look: the web profile grows in place with "Show more" and has no such page. That one is on purpose
(#1894).

Guidelines, as opened for #1863, #1926 and #2092 (`.agents/skills/ux-research/findings/`) and for this change:

| Page                                                                                                      | What it says here                                                                 | This design             |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ----------------------- |
| [Apple, Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | Grouped style: headers and room part the groups; an arrow for a row that leads on | Follows                 |
| [Apple, Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)                 | A title under 15 characters, the back symbol without a label                      | Follows ("Sessions")    |
| [Material, Lists](https://m3.material.io/components/lists/guidelines)                                     | A row opens a page; meta text at the end                                          | Follows                 |
| [NN/g, Infinite scrolling](https://www.nngroup.com/articles/infinite-scrolling-tips/)                     | No way of paging is best; "back" must return to the place                         | Follows                 |
| [NN/g, Skeleton screens](https://www.nngroup.com/articles/skeleton-screens/)                              | A skeleton for a page that loads, never a still "Loading..."                      | Follows                 |
| [NN/g, Empty states](https://www.nngroup.com/articles/empty-state-interface-design/)                      | Say that there is nothing only once that is known                                 | Follows (count, notice) |

Other apps: Google Maps' "See all" under "You" opens the full list on a page (read in its help, #1863). No app was opened for the dated list itself.

## 5. Motion

| Change                                             | Motion                                                                                    |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| The page opens and closes                          | The system's stack                                                                        |
| "Show all" comes (a seventh day) or goes           | Fades in or out in the footer, the sections below slide (`AscentList`, existing)          |
| The number in "Show all" and in the count line     | Changes at once: a label, not a value the person set                                      |
| Placeholders give way to days                      | No motion: another list takes their place (existing rule of `AscentList` and `RouteList`) |
| A row opens or closes on the page                  | The row stays, its content moves as on the profile, the rows below slide (`useSlide`)     |
| An ascent goes (delete) or comes (sync, a new log) | Fades out fast or in late, the others slide to their places (`useArrivals`)               |
| A day's last ascent goes                           | Its heading fades with it                                                                 |
| The upload mark leaves a row                       | As on the profile, inside the row                                                         |
| A press on a row or on "Show all"                  | The press effect of `PressableRow` and `ToggleRow`                                        |
| Reduced motion                                     | Everything above at once                                                                  |

The slide of the rows below an opening row is the one part that is not known to work from reading: a FlashList places rows by `top`, and the row's
own content springs. Task 1.1 tries it on both systems before anything else is built, and holds the fallback.

## 6. Risks

- #2092 is open. This branch stands on it and touches `RouteList.tsx` (one line) and `profile/index.tsx` (one line) again. A change there before its
  merge means a rebase here.
- The thread of #1851 touches `profile/index.tsx` too: the change there is the one `onAll`.
- The day cards on iOS show the page between two rows while they close up (`RouteList` hides that with one card behind all rows). With a card per
  day that trick does not fit: seen on a device first, then decided.
