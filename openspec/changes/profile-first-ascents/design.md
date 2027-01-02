# Design

Native paths are under `apps/native/src/`. Every read is a live read of synced tables on the device. There is no write, no mutator,
no remote function and no schema change.

## Context

| Piece                                               | Use here                                                                     |
| --------------------------------------------------- | ---------------------------------------------------------------------------- |
| `useFirstAscents` in `profile/routes/`              | The ids and years, latest year first, with `state` and `retry`. Unchanged    |
| `useRouteRows` in `profile/routes/`                 | The rows of the six ids that show, with `settled`, `failed` and `retry`      |
| `RouteCard`, `SHOWN` in `profile/routes/`           | The card, its placeholders and "Show all". `detailOf` carries place and year |
| `ProfileSection` in `profile/`                      | The title                                                                    |
| `SectionNote` in `route/section/`                   | The note with "Retry" when the section cannot be read, as a route's sections |
| `groupRow`, `useGroupColors` in `ui/group`          | The card around that note                                                    |
| `useOwnTypes` in `ascents/own/`                     | The ascent type of each route, as every list of routes takes it              |
| `LogbookList`'s `sections`, `AscentList`'s `footer` | Where the section goes: one more keyed part after the projects               |
| `ContentNotice`, `useNoticeRoom` in `ui/notice/`    | The invitation of a person without ascents. It learns to share the page      |
| `/profile/list/first-ascents` (`RouteListPage`)     | "Show all" pushes it. It exists                                              |
| `useLayoutMotion` in `ui/motion/`, `LinkCard`       | Every motion below, none new                                                 |

Options checked before anything is built by hand: every part is an existing component. Expo UI's `List` was not taken for the same
reason as in the projects: the card is the React Native `LinkCard` inside the logbook's `FlatList`. Nothing is drawn by hand.

`useProjectSections` is the pattern. Its `heldOf` is not needed here: the year of a row comes from the list of ids, not from a
second read, so a row can never show another route's year, and `useRouteRows` already keeps the rows it has until the next read
ends.

## Goals / Non-Goals

**Goals:** the section in all its states, also for a person without ascents; small edits to the profile page, which #1894 touches too
(a hook call and its parts).

**Non-Goals:** as in the proposal. No change to the project sections or the read.

## Decisions

### Look

The look in a sentence: one more titled card of routes at the end of the profile, each row with "Area, Block · 2024" below its name.

**Effort** small, **deviation** none: every part exists and is used as elsewhere.

#### Guidelines

| Page                                                                                                      | What it says on this                                                                            | This design                                                            |
| --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| [Apple, Loading](https://developer.apple.com/design/human-interface-guidelines/loading)                   | Show something as soon as possible, placeholders that the content replaces                      | Follows: placeholder rows, as many as there will be routes             |
| [Apple, Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback)                 | Status near the items it describes, without an alert for what is not critical                   | Follows: the note stands in the section's place                        |
| [Apple, Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | Short text in rows. Nothing on a failed or empty part of a page                                 | Follows with one second line                                           |
| [Material 3, Lists](https://m3.material.io/components/lists/guidelines)                                   | Supporting text of one to three lines below the label; details such as a date may also trail    | Follows: the year is supporting text, the grade keeps the trailing end |
| [Material 3, Progress indicators](https://m3.material.io/components/progress-indicators/guidelines)       | One indicator for a group, in the place where the content will appear. Nothing on a failed part | Follows: the placeholders stand where the rows come                    |
| [NN/g, Error messages](https://www.nngroup.com/articles/error-message-guidelines/)                        | Show the error close to its source, in plain words, with a way to resolve it                    | Follows: named after the section, with "Retry"                         |
| [NN/g, Empty states](https://www.nngroup.com/articles/empty-state-interface-design/)                      | An empty container should say so and lead to the task that fills it                             | Differs on purpose for "no first ascent": see option 3 below           |

Apps: five help pages were tried (theCrag, Strava, Mountain Project, Apple Music, Goodreads). None says how a profile shows a part
that failed, an empty optional list, or the year of a first ascent. None was used on a device. The evidence is the guideline pages
above alone.

No dark pattern: nothing is preselected, hidden or counted.

#### Options

1. **The year.** A: "Area, Block · 2024" in the second line (taken, the issue's proposal: the list is sorted by it). B: no year, as
   in the PWA. C: the year at the trailing end, where the grade is. Effort small, deviation none for A and B; C moves the grade.
2. **A section that cannot be read.** A: title and a note "First ascents didn’t load" with "Retry" (taken: NN/g, and the
   user's standing wish for app pages that a failed part says which one it is, given with this issue). B: the section is missing, as the projects do since #1849. Effort small,
   deviation none for both.
3. **No first ascent.** A: no section (taken, the issue's proposal, as for projects). B: the title over "No first ascents yet", as
   the PWA does for a linked person. The person cannot fill this list themselves: a first ascensionist is linked by an admin and
   routes are credited in the guidebook, so NN/g's reason for an empty state, leading to the task, does not apply, and the read
   cannot tell the two cases apart.
4. **A person without ascents.** A: the invitation takes the room it needs and the section follows (taken). B: the invitation
   keeps the whole page and the section starts below the fold, where nobody looks for it.

#### Differences from the PWA

| PWA                                                    | App                                              | Kind                                     |
| ------------------------------------------------------ | ------------------------------------------------ | ---------------------------------------- |
| "Area · Block" as a crumb above the name               | "Area, Block · 2024" below the name              | Place: #1847. Year: confirmed 2027-01-02 |
| The list grows in place with "Show more"               | Six rows, then "Show all 24" opens a page        | Decided in #1847                         |
| A linked person without routes: "No first ascents yet" | No section                                       | Confirmed by the user, 2027-01-02        |
| A tap opens the row with "Show on map" and "Details"   | A tap opens the route                            | Decided in #1847                         |
| A failed read shows the generic error                  | "First ascents didn’t load" with "Retry"         | The user's wish, option 2                |
| The invitation is a row above the page                 | The invitation stands in the logbook's place     | As today (#1551)                         |
| First ascents show below a logbook that failed         | The section is missing until the logbook is read | Confirmed by the user, 2027-01-02        |

### The parts

`profile/` and `profile/routes/` hold seven modules each. So the read of the first ascents moves with the section into one folder
by topic, `profile/routes/firstAscents/`: `firstAscents.ts` with its test and `useFirstAscents.ts` move there unchanged, and
`profile/routes/` then holds six.

- `profile/routes/firstAscents/section.ts`, create, with a test: the rules without a component.
  - `shownOf({ whole, list, rows, before })` gives `'none' | 'failed' | 'routes'`. `none` unless the logbook is whole (`whole` of
    `useLogbook` is true for an empty logbook and for one that has arrived as a whole). `none` for `empty` and `notDownloaded`,
    and while the ids load. A section that said `failed` `before` keeps saying it until both reads have ended, the ids' and the
    rows': "Retry" must not take the pressed button away. `failed` when the ids failed, or the rows failed and none shows. `none` when the rows
    have settled without one (every route is gone). Otherwise `routes`.
  - `placeLine(routes)` gives the `detailOf` of the card and of the page: the places joined as `cardLink` does, then " · 2024"
    where the year is known.
  - `pendingOf({ before, list, logbook })`: the logbook is `empty`, the ids still load and the section did not say `failed` `before`. The page shows the logbook's placeholders until
    then, so the invitation never stands in the middle first and jumps up when the section comes.
- `profile/routes/firstAscents/FirstAscentSection.tsx`, create, with stories for every state: drawing only. `ProfileSection` with
  the title, then `RouteCard`, or for `failed` a card of `groupRow` around `SectionNote` with the new text and `common_retry`.
- `profile/routes/firstAscents/useFirstAscentSection.tsx`, create: `useFirstAscents`, `useRouteRows` for the first `SHOWN` ids,
  `useOwnTypes`, `useGradeOf`, and `shownOf` with what it said before. It returns `pending` and the keyed parts for `sections`,
  none or one with the key `firstAscents`. "Retry" calls the `retry` of both reads.
- `app/(tabs)/profile/index.tsx`: calls the hook, adds its parts after the projects' and pushes `/profile/list/first-ascents` for
  "Show all". It passes the project sections only while the logbook's state is `rows`: `useProjectSections` holds a list until the
  next read has ended, so after the last ascent is deleted an old "Open projects" would stand below the invitation for a moment,
  which `!notice` in `AscentList` hides today. It passes `loading` as the logbook's state while `pending`.
- `app/(tabs)/profile/list/first-ascents.tsx`: passes `detailOf={placeLine(routes)}` to `RouteListPage`, which takes it, and
  imports from the new folder. The page's spec asks that a row shows what the card's row shows.
- `ascents/list/AscentList.tsx`: the footer also shows below a notice, and the notice then takes no room of the page
  (`notice && !footer?.length && room`). A route's ascents pass no footer, so they stay as they are.
  The parts wait until the notice has its height, which a hosted notice lacks at first, and do not slide while a notice
  stands: they would start on top of it.
- `ui/README.md`, "Content notice": a notice with parts of the page below it stands at the top, at its own height.
- `apps/native/.claude/rules/guidebook.md`: a line for the section.

### What the person sees move

"Spring" is the house spring of `useLayoutMotion`. With reduced motion everything happens at once. Nothing here is new motion.

| Change                                                | Motion                                                                                                                                |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| The section shows (logbook whole, ids read)           | It fades in at the end of the page, as a footer part does                                                                             |
| The section goes (the last route is gone)             | It fades out                                                                                                                          |
| Placeholders become rows                              | At once, as the card does: same height                                                                                                |
| A route is added or removed by an edit                | `LinkCard`: the row fades, the others slide with the spring                                                                           |
| A project section above comes or goes                 | This section slides with the spring                                                                                                   |
| "Retry" is pressed                                    | The note stays until the read has ended, then the card takes its place at once. The height changes without motion: it follows a press |
| A person without ascents opens the profile            | Placeholders until the logbook and the ids are read, then the invitation and the section together                                     |
| The last first ascent goes while the logbook is empty | The section fades out and the invitation moves to the middle at once: the edit is made on another page                                |
| "Show all" row appears at the seventh route           | `LinkCard`: it fades in                                                                                                               |
| The year of a row changes                             | At once: the edit is made on another page                                                                                             |
| The last ascent is deleted, with first ascents        | The project sections fade out below the invitation, as footer parts do                                                                |

## Risks / Trade-offs

- #1894 edits the profile page at the same time: the hook call and the `sections` line can conflict. Rebase after whichever merges first.
- The project sections stay missing when unreadable while this one says so. A follow-up issue asks the user whether they change.
- `useFirstAscents` has not run on a device. The first look does that.
