# Design

Native paths are under `apps/native/src/`. Every read is a live one of synced tables on the device. The one write is the
existing delete (`ascents/deleteAscent.ts`). No schema change, no new copy.

## 1. What exists

| Piece                                                  | Use here                                                                       |
| ------------------------------------------------------ | ------------------------------------------------------------------------------ |
| `LogbookRow` (#1810)                                   | The row, unchanged                                                             |
| `useLogbook` (#1811)                                   | Days, photos, state, retry                                                     |
| `useAscentRow` (#1801)                                 | What a row does, once it takes the route's name for each ascent                |
| `AscentList` in `ascents/list/`                        | The list of a route's ascents page: header, headings, cards, states and motion |
| `dayName` in `feed/page/items.ts`, from `headingOf`    | A day as "Today", "3 days ago" or a date                                       |
| `ActionButton` (`inline outlined`), as in `FeedEnd`    | "Show more"                                                                    |
| `readNotice`                                           | The not downloaded and failed states                                           |
| `openPage('/routes/<id>')`, `openMedia`, `useBarInset` | Where a row leads, the room for the tab bar                                    |

## 2. How much shows, and in which list

Six days first, then six more for each press, as on the web, so what the web shows below its list (projects, first ascents)
stays within reach when it comes to the app.

| Option for the list                           | Verdict                                                                                                   |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Expo UI `List` (SwiftUI `List`, `LazyColumn`) | Its rows are native views. The row is React Native (note, photos, badge) and would be hosted one by one   |
| `Animated.FlatList`, through `AscentList`     | **Taken.** Does all of it already, also how rows open, come and go. It draws about ten screens either way |
| FlashList 2, as in the place sheets           | Worth its own motion code for lists that start long. This one starts with about a screen or three         |

## 3. The list

- `AscentList` takes `items` in place of `mine` and `community`, and is generic over the ascent. `AscentsScreen` calls `routeItems`
  itself. It also takes `footer`, and `lead`, what its placeholders start with (an avatar, or nothing here).
- `ascents/logbook/page/days.ts`, new: `dayItems(days, now)` gives a heading for each day (`day-<day>`) and its rows, with the
  helper that `ascents/list/items.ts` has for one section. Rows are keyed by `uuid`, which the server's copy keeps.
- `ascents/logbook/page/notice.ts`, new: the page's notice by state, from `readNotice` and `profile_firstAscentNudge`,
  `profile_firstAscentNudgeBody` and `tab_explore`, which the catalogue has. "Explore" leads to the map of the Explore tab, over whatever is open there.
- A notice stands in the middle of the room below the header, as on the ascents page (`useNoticeRoom`).

## 4. The page

- `app/(tabs)/profile/index.tsx` joins `useNumbers`, `useLogbook`, `useReader` and `useAscentRow`, and hands them to
  `ascents/logbook/page/LogbookList.tsx`, which the stories draw too. That one holds how many days show and which rows are open.
  Several may be open: with one at a time, opening a row below an open one would pull it up.
- The list keeps itself clear of cutouts at the sides. `ProfileHeader` therefore drops its own side paddings, still subtracts
  the insets where it counts its room, and its greatest width becomes the column's (672 in place of 640), so that tiles and
  cards share their edges.
- `useAscentRow` gives back a function of the ascent and its route's name, because here each row has another one. Its two callers
  pass theirs there.
- "Recent sessions" (`ProfileSection`) stands above the days, a level over their headings, and not above a notice.
- The temporary Debug button stays between the numbers and the list until #1150.

## 5. The read

`LOGBOOK_SQL` brings each ascent's files as JSON, as `ASCENTS_SQL` does since #1801, and the second read goes. Measured in Node on
33,000 ascents (3,000 of them the person's own), 15,000 routes and 6,000 photos:

| Read                | Time          |
| ------------------- | ------------- |
| Ascents, then files | 140 to 190 ms |
| Both in one         | 124 to 140 ms |

This removes `LOGBOOK_FILES_SQL`, `filesByAscent`, the `files` part of `logbookState`, and the second `useRead` with its comment.
The viewer pages through the whole logbook, newest upload first, as on the web. Its address names the climber and it reads
the files itself (`pagesOf`), because the ids of 3,000 photos would be an address of 100 kB. The other lists still name theirs.

## 6. What the person sees move

"Spring" is the house spring: 0.4 s, no bounce. With reduced motion everything below is at once.

| Change                                         | Motion                                                                                            |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| A row opens or closes                          | As on a route's ascents page: height, arrow, note and photos, and the rows below, with the spring |
| An ascent comes                                | It fades in, the rows below move down with the spring. The numbers stay                           |
| An ascent is deleted                           | It closes with the spring while those below follow. The last of a day fades out                   |
| The last ascent of a day is deleted            | Its heading fades with it, the days below move up, and a seventh day may come in at the end       |
| "Show more"                                    | The new days fade in where the button stood. The button is below them at once, or gone            |
| A neighbour becomes the first or last of a day | Corners and line change at once, under the row that closes                                        |
| The waiting mark leaves, grades arrive         | As in the row (#1810)                                                                             |
| Placeholders become rows                       | At once, like the app's other lists: a fade would show both                                       |
| "Recent sessions" goes with nothing logged     | At once, with the placeholders below it: it stands there from the start, so that nothing jumps    |
| Placeholders become a notice                   | The notice fades in, as everywhere (`ContentNotice`)                                              |
| "Today" becomes "Yesterday" at midnight        | At once: it is a text that nobody waits for                                                       |
| A press on a row                               | iOS darkens it, Android ripples                                                                   |

## 7. Layouts

One centered column of at most 672 points on every window, below the header, which already stands beside its numbers in a low
window. On the foldable iPhone the clock lies over the top right corner: the numbers and cards stay in the safe area.

## 8. Speed

In a release build on a phone, with 3,000 ascents: the page opens, scrolls to the end of six days, and scrolls after ten presses on "Show
more" (about 200 rows). It is good when a fling loses no more frames than the ascents page of a route with as many, measured
in the same session with `dumpsys gfxinfo`. If it loses more, the list becomes a FlashList, with the place sheets' motion.

Measured on 2026-12-29, five flings down and five up, frames that missed their deadline:

| Page                                         | First run | Second run |
| -------------------------------------------- | --------- | ---------- |
| Profile, six days                            | 0.3 %     | 0.4 %      |
| Profile after ten presses on "Show more"     | 14.0 %    | 10.6 %     |
| The ascents page of a route with 207 ascents | 15.9 %    | 9.5 %      |

So the list stays as it is.

## 9. Differences from the web

- The web's hint leads to its search, here to Explore, which holds the search.
