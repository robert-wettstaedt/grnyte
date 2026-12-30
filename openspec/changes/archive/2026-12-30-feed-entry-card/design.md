# Design

## Context

- `feed/entry/edit/EditEntry.tsx` stands around every entry, whole or quiet, and stays while an edit opens. It draws the line
  between entries and cuts off what is on its way.
- `feed/entry/FeedEntry.tsx` is the sentence. `RowsEntry.tsx` puts the claim, the rows, `MoreRow` and `ChangesRow` into one group
  below it, whose shape each part draws itself with `groupRow(first, last)` from `ui/group.ts`. The photos and the reactions of a
  single row stand outside of that group.
- The row of an ascent is `ascents/row/opening/OpeningRow.tsx` on `ToggleRow.tsx`. `ascents/row/AscentRow.tsx` (a route's ascents)
  and `ascents/logbook/LogbookRow.tsx` use it too, each row with a ground of its own.
- `useGroupColors()` swaps the page and the group in light mode on iOS only. Android's groups are darker than their page there.

No reads, writes or tables change: the feed's entries are synced streams on the device, a reaction is the same mutator as before.

## Decisions

**The card stands around every entry, in `EditEntry`.** `feed/card/EntryCard.tsx` (new, `feed/entry/` is full) is the view `EditEntry` had around its
content: it keeps the motion and the cut, and gets the margin, the corners and the ground. For a quiet edit it is the same view
without its ground, so one view grows from the line to the card and its round corners cut what is on its way. A card inside
`FeedEntry` would be less code, but then nothing cuts the corners while it opens, and the press on the line would show square
behind it.

**Rows stand in the card without a look of their own.** `ToggleRow` and `OpeningRow` get an optional `ground`: without it a row has no ground, corners, margin or line, and only still cuts off what does not fit while it opens. Both other users pass one, as before. `PlaceItem`, `MoreRow`, `ChangesRow` and `ClaimStrip` lose
theirs. With that `first` and `last` go from `RowPlace`, and `last` from the list's items: nothing depends on the place in a group.

**The line above a row is `feed/rows/RowLine.tsx`** (new), drawn by `RowsEntry` and `ChangesRow` above the row, not by the row below
itself: a row that joins or leaves takes its own line along, and the last row needs no exception. It runs from one inner edge of
the card to the other, as it also parts the sentence from the first row. The reactions at the end of an entry get the same line when a row or "Show changes" stands above them, and none below the words or photos alone. There it is a border of the first bar
that shows, since it may only show while that bar does. Its color is a new role `divider`: Material's `outlineVariant`, and on iOS
the separator the app has as `border`. `border` is `outline` on Android, which Material keeps for the edges of controls.

**The card's colors are `useCardColors()` in `ui/group.ts`**: the lighter of `background` and `surface` is the card, the other the
page, on both systems. In dark mode that is the pair as it was. `useGroupColors()` stays as it is for the pages of routes and profiles, their lists and the map's sheets, and in the feed for the color of the day headings and for the sheet of changes.

**A claim comes before the sentence** as the `claim` slot of `FeedEntry`. The photos then always stand above the rows, so the one
exception for a claim goes.

**While it loads**, `FeedList` shows three cards with `<RowPlaceholders count={1} lead="avatar" />` in each. `RowPlaceholders` itself stays.

**The space.** Each part of a card ends with its own 12 of room, and `FeedEntry` has no gap, so a part that is missing leaves none.
An entry without rows has its reactions right below the words, without a line, which keeps it low. Between two cards are 12 on
iPhone and 8 on Android (Material: "8dp max"). The quiet line keeps the inner room of a card, so the pen stands where the
avatar will, and the arrow stays in place when it opens.

**System and library options.** Expo UI has Material's `Card` and `ElevatedCard` for Compose and SwiftUI's `Section` and `List`.
Each is a native tree of its own: the entries hold React Native views (gestures, `expo-image`, markdown, layout motion), which
would need a native host and an `RNHostView` per card, each measured on its own while the list scrolls, and could not grow with the app's motion. A plain
view with Material's and Apple's values gives the same look. React Native has no card.

**Guidelines.**

| Page                                                                                                      | What it says                                                                                                | Here                                                                                                                                           |
| --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Material 3, [Cards, guidelines](https://m3.material.io/components/cards/guidelines)                       | One subject per card, dividers may part regions, one shared elevation, no swiping content in a card         | As said, except the photos of an entry: they already scroll sideways, and #1919 decides their look                                             |
| Material 3, [Cards, specs](https://m3.material.io/components/cards/specs)                                 | Corners 12, padding 16, at most 8 between cards. Filled: surface container highest. Elevated: container low | Padding and gap as said. Corners 16, as every group in the app. The card is `surface` on a `surface container` page, without a shadow (chosen) |
| Material 3, [Divider](https://m3.material.io/components/divider/guidelines)                               | Inset dividers part related content, with equal insets. Use them sparingly                                  | Inset on both sides, above rows and above the reactions. One pixel on Android too, not Material's 1 (chosen)                                   |
| Apple, [Boxes](https://developer.apple.com/design/human-interface-guidelines/boxes)                       | A border or a background parts a box. Nested boxes feel busy. Keep a box small against its view             | A background, and the nested box goes. A long session is taller than the screen, as in any feed                                                |
| Apple, [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | The grouped style parts groups by space                                                                     | The grouped background, corners and margins of iOS 26 lists                                                                                    |

**What goes first, and what is tested.** Removed before anything is added: the line between entries, `last` from the list down to
`EditEntry`, `first` and `last` of the feed's rows, and the claim's exception for photos. Tests come first for the role
`divider`, the list's items and the bar that has the line. The rest is look and motion, which stories and recordings show.

## What a person can see change

| Change                                         | Motion                                                                                                                         |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| An edit opens or closes                        | The card's ground fades (0.15 s), its height moves with the entries below (0.4 s, no bounce), the line and the entry fade over |
| "2 more" opens or closes the rest              | The card's edge moves and uncovers the rows, "2 more" fades over to "Show less", the arrow turns                               |
| An ascent opens or closes                      | As before: the row grows, and the card and the entries below with it                                                           |
| A reaction comes or goes                       | The chip fades, the others make room. The first or last one of an entry with rows takes the line above along                   |
| A row or "Show changes" comes in by a sync     | It fades in with its line, once the rows below have made room                                                                  |
| A new entry comes in at the top                | It fades in as a card, the others move down                                                                                    |
| The first entries take the placeholders' place | At once, card for card                                                                                                         |
| Light and dark                                 | With the system                                                                                                                |
| With reduced motion                            | Places and heights at once, and the ground too. Only words fade over                                                           |

## Differences from the PWA

- No border around a card (agreed). The web has a page and a card of almost one shade, and a stronger border for a claim.
- The time stands on the second line, not at the end of the first (agreed).
- A note has no line at its left (told, no objection).
- Thin lines part the rows. In the web only one line stands above the reactions.
- "Show changes" is a row that opens a sheet, not a button beside the reactions that opens the list in the card (chosen).

**The margins** are 16 beside the card and `GROUP.padding` inside (chosen on both systems over 8 and 12, which Material and iOS's grouped
lists do not have, and which would part the cards from the title on iPhone).

## Risks / Trade-offs

- [Android's tab pill and, on a tablet, its rail have the color of the new page in light mode] → the pill keeps its shadow, and the rail has none. Both are looked at in the verification.
- [Muted text now stands on the page in light mode, for an edit's line and the day headings] → it is Apple's own pair (secondary label on the grouped background, as in the headings of a route's page), 3.3 to 1 where white gives 3.4. It stays Apple's color, so no test asks for 4.5.
