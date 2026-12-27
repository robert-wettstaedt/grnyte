# The route above the ascent form, with its badge and stars

## Why

The form for a new ascent names its route as plain text, such as "Karma · 8A". A grade is always its badge in the app,
and the rating is missing, so the route is harder to recognize than in the search or the feed.

## What Changes

- Above the fields stands a card with the route's name on the left, and its grade badge over its stars on the right, as in
  a search result. In large text the badge and the stars stand below the name.
- The card cannot be tapped, and shows it: no arrow, no icon and no reaction to a touch.
- A long name wraps and is never cut.
- A route without a name says "Unnamed". One without a grade shows no badge, one without a rating three empty stars.
- A screen reader says name, grade and rating once, as one element.

## Compared with the web app

| Web app                                         | App                                       | Why                                                          |
| ----------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------ |
| A card that leads to the route                  | A card without a tap and without an arrow | On purpose: a form is a modal page, and a tap would leave it |
| The badge on the left of the name               | On the right, over the stars              | On purpose: as in the app's search results                   |
| No rating                                       | The stars                                 | On purpose: asked for                                        |
| The areas and the block above it, each a link   | Not there                                 | On purpose: the form is opened from the route                |
| A route without a grade has a badge with a dash | No badge                                  | On purpose: as in the app's search results                   |
| A long name is cut                              | It wraps                                  | On purpose: the form must not lose what it is about          |

Two versions without a card were tried. With the badge and the stars at the right edge, the gap made them look unrelated
to the name. With them below the name, the three read as one, but in a layout that no other row has.

## What is used

- `GradeTag` and `Stars`, unchanged. New is `RouteLine` beside them, which puts a name with them.
- `ResultRow` and the feed's `Climb` draw the same three things, but as rows to tap, with an icon, a place or a note.
- The header of a route's ascents has the name and the badge too. It is a page's large title, cut at two lines, with the
  number of ascents in place of the stars, so it stays as it is.
- The form's line above the fields (`subtitle`) also takes a React Native element, which stands in a card: a section of the
  SwiftUI form through `RNHostView`, and on Android the filled box of the form's fields.
- SwiftUI's `LabeledContent` and Material's `ListItem` would hold a name and something at its end. Both would need the
  badge and the stars built a second time in SwiftUI and Compose, so they do not fit.

## Guidelines

| Page                                                                                                      | Where the design differs                                                                                                            |
| --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| [Apple, Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | Followed: a disclosure indicator says that a row leads on, so this one has none. The text stays whole.                              |
| [SwiftUI, LabeledContent](https://developer.apple.com/documentation/swiftui/labeledcontent)               | Followed: a form's row may show a value that is only read, its label at the start and the value at the end.                         |
| [Apple, Typography](https://developer.apple.com/design/human-interface-guidelines/typography)             | Followed: the name has the body size of 17, the badge 12, above the smallest size of 11.                                            |
| [Material 3, Cards, guidelines](https://m3.material.io/components/cards/guidelines)                       | Followed: only the container is required, actions are not. It advises against a card where spacing alone would do. Here it did not. |

## What moves

| State change                                 | How it moves                                                                                              |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| The line appears with the fields             | At once, with the page: the form shows when its route is read                                             |
| The badge arrives after the grades are read  | At once, in a place that an unseen badge keeps, so that nothing below moves. Rare: they are on the device |
| The text size changes while the form is open | At once, as the system does it                                                                            |

Nothing else changes while the form is open.

## Impact

- `apps/native/src/route/`, `apps/native/src/forms/` and `apps/native/src/ascents/form/`. The rating is read from the synced
  `routes` table. No new sync data, no schema change, no new text, and nothing that an open tab of the web app would notice.

## Non-goals

- A shared frame for the rows that can be tapped (#1528).
- Other places that show a grade as plain text (#1592).
- Anything that happens on a tap.
