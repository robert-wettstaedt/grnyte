# Design

Paths are under `apps/native/src/`. The row follows the feed's ascent row, whose design is in
`openspec/changes/archive/2026-12-26-native-ascent-card/design.md`.

## 1. What exists

| Part of the row                                | Comes from                             | Change                                                  |
| ---------------------------------------------- | -------------------------------------- | ------------------------------------------------------- |
| Opens in place, arrow, note, photos, motion    | `ascents/row/opening/OpeningRow.tsx`   | None                                                    |
| Name as a link, place below, grade above stars | `feed/rows/NameLine.tsx` with `detail` | `entity` narrows, `detail` is `UNSPOKEN`, new `waiting` |
| Icon of how it went                            | `ascents/row/TypeBadge.tsx`            | None                                                    |
| Edit and Delete                                | `ascents/row/RowActions.tsx`           | None                                                    |
| Conditions and "not uploaded" in words         | `ascents/row/spoken.ts`                | `factsOf` joins them for both rows                      |

- `NameLine` and `useNameLine` take a whole `FeedEntity` and read `name`, `gradeFk` and `rating` only. Their prop narrows to
  these three, so that a logbook ascent fits.
- `detail` is read out on its own today. Its one user, `PlaceItem`, hides that behind a label around everything. In
  `OpeningRow` the content stays reachable, so `detail` takes `UNSPOKEN`: the row's sentence says it.
- `waiting` draws the `cloud-off` icon of the route's list (`AscentRow`) after the name, in large text after the stars, where the name takes two lines.

The feed's `AscentItem` cannot be the row itself: it reads an entry of the feed and draws its reactions.

## 2. What is new, in `ascents/logbook/`

- `Opinion.tsx`: "Opinion", grade, stars and the conditions, the line that `AscentItem` draws inline in its `foot`.
- `spoken.ts`: `opinionOf(ascent, gradeOf)`, the words "Opinion 7A+, 3 of 3 stars" or nothing, taken out of `spokenAscent` in
  `feed/ascent/rules.ts`, where they are inline; and `spokenLogbook`, the sentence of the whole row.
- `LogbookRow.tsx`: draws the row, with "not uploaded" in words (`factsOf`) in its foot beside `Opinion`. It takes its data and callbacks as props and reads nothing itself. Its ascent is an `Ascent` with
  `route: { gradeFk, id, name, places, rating }`. `places` has the area first and the block last and is joined with a comma, as
  the feed does (`whereOf`). The read (#1811) fills it.

`OpeningRow` lets a row open for any `foot` that is not empty. So the check whether there is an opinion, conditions, a wait
or an action stays with the caller, or a bare row would open onto nothing.

No system or Expo UI component opens a row in place that shows two lines of a note while closed. The table "Checked before
building by hand" of the feed's row holds here too. This row adds no control of its own.

## 3. What moves

| Change the reader sees                      | How it moves                                                                                                                     | Reduced motion |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| The row opens or closes, also in mid-motion | `OpeningRow`: one spring without bounce, turned round where it is                                                                | At once        |
| The arrow turns, the photos grow            | The same spring                                                                                                                  | At once        |
| Opinion, conditions and buttons come and go | Fade over 150 ms, as `OpeningRow`'s foot                                                                                         | At once        |
| Press on the row                            | The ground answers on touch down; ripple on Android                                                                              | Same           |
| Press on the name, a photo, a button        | Dims on touch down, on both platforms                                                                                            | Same           |
| The waiting icon goes after the upload      | At once, as in the route's list. A closed row keeps its height at normal text size; an open one also loses the words in its foot | Same           |
| A grade arrives                             | At once, in a height kept for it. In large text its line comes with it, as in the feed                                           | Same           |

## 4. Guideline pages opened

| Page                                                                                                                                     | What it says                                                                                              | Here                                                                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| [Apple, Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)                                | Succinct text; a small image at the leading end; larger content belongs in a detail view                  | Follows with the icon and two lines. Differs: note and photos open in the row, not in a view of their own |
| [Apple, Disclosure controls](https://developer.apple.com/design/human-interface-guidelines/disclosure-controls)                          | Down while hidden, up while visible; no more than one disclosure button in a view                         | Follows with the arrow. Differs: one per row, and the whole row is the button                             |
| [Material, Lists: guidelines](https://m3.material.io/components/lists/guidelines)                                                        | One to three lines of supporting text; the leading icon relates to the label; an item expands full screen | Follows with icon, lines and gaps. Differs: it expands in place, since what is added is a line or two     |
| [Material, Lists: overview](https://m3.material.io/components/lists/overview) and [specs](https://m3.material.io/components/lists/specs) | The segmented style is the new one (December 2025): corners of 16 outside and 4 inside                    | Follows (`groupRow`)                                                                                      |

All differences are those of the feed's row and of the route's list.

## 5. Differences from the web profile

| Web (`AscentRow.svelte` in its logbook mode)             | App                                      |                                                                                                                                    |
| -------------------------------------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| The climber's own grade and stars                        | The route's; the climber's once it opens | On purpose, as in the feed. The owner was shown both and can still choose the web's order; #1812 is the first page to draw the row |
| An empty grade and empty stars where there is none       | Nothing                                  | On purpose, as in the feed                                                                                                         |
| The place above the name                                 | Below it                                 | On purpose, as in every row of the app                                                                                             |
| The type's icon after the name, places joined with a dot | Before the name, joined with a comma     | On purpose, as in the feed                                                                                                         |
| Three photos and "+N" while closed                       | A strip that runs on to the edge         | On purpose, as in a route's list                                                                                                   |
| Every row opens                                          | Only a row with more to show             | On purpose, as in a route's list                                                                                                   |
| A line to review a refused edit (`ReviewLine`)           | Missing                                  | Open: #1803 opens a refused ascent from its notice                                                                                 |

## 6. Risks

- Edit and Delete beside opinion and conditions do not fit one line on a small phone. They wrap below, at the right.
- Taking the line out of `AscentItem` must not change the feed: its stories are compared before and after.
- Only a story imports `LogbookRow` until #1812. `lint:unused` accepts that.
