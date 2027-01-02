# Design

## Context

See `proposal.md` for the why and the cut of #1284. What exists:

- The PWA's row is `apps/web/src/lib/entities/feed/notification/row/NotificationRow.svelte`: a bordered card with a
  header (avatar, symbol or video tile, the sentence in semibold, the region below it where no entity row follows, the
  time at the right) and the feed's `HydratedRow` below. An unread row has a tinted border and ground. Its sentence is a
  message key and values from `caption.ts`.
- The native feed draws an entry as `EntryCard` around `FeedEntry`: the actor's disc, `Sentence` (names in bold), a gray
  line below with the time, and rows such as `PlaceItem` parted by `RowLine`. The user chose this look on 2026-12-30.
- The device already syncs the reader's notifications (`inbox` stream) and the shared package already holds the read
  (`INBOX_SQL`), the read mark (`markReadQueue`) and `pathnameFor`. None of it is used by this change.

## Goals / Non-Goals

**Goals:**

- One component that the inbox page can hand a prepared notification to, with every state visible in Storybook on an
  iPhone and an Android phone.
- No second copy of the feed entry's head: both draw the same part.

**Non-Goals:**

- Anything that reads or writes data. The row takes plain values.
- A look for the page around the rows (margins between cards are the feed's, day headings come with the page).

## Decisions

### Look

A notification is one card of the feed's kind: the start picture, the sentence with bold names, a gray second line with
the region and the time, and the thing it is about below a thin line. Unread is a tinted ground and a dot at the end of
the first line.

| Option                                                                                                                             | Effort | Deviation | For                                                                                   | Against                                                                                            |
| ---------------------------------------------------------------------------------------------------------------------------------- | ------ | --------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| **A. The feed's card, tint and dot for unread** (chosen)                                                                           | 2      | 1         | Same parts and look as the feed the user chose; closest to the PWA; rows of two kinds | Cards for entries that are mostly alike take more room than a list                                 |
| B. Rows of one system list with lines between them, a dot at the start for unread, the thing as a second line of text              | 2      | 0         | What Apple's Mail and Material's lists do for alike entries; most rows per screen     | A look beside the feed's for the same sentences; the grade badge and stars need a row in a row     |
| C. A copy of the PWA: a border around each card, the whole sentence in semibold, the time at the right, a tinted border for unread | 2      | 2         | Identical to the PWA                                                                  | The user ruled borders and the time at the right out for the native feed; color alone marks unread |

Effort and deviation are on the scale from 0 to 3 that earlier changes used (effort: a line, under an hour, a few
hours, most of a day; deviation: the platform's own, custom but small, outside the guidelines for a moment, the same
but lasting).

A is built because it adds no new look to the app: the card, the sentence and the row are the feed's, which is itself a
custom but small step from both guidelines. The user was away when this was decided, so the choice between A and B is
the first question of the first look.

### Guidelines

| Page                                                                                                                      | What it says on this                                                                                                                                                                                                                     | This design                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| [Apple: Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)                 | Prefer text in a list, keep item text succinct, a small image at the leading end followed by a label. Nothing on unread rows or on a linked thing in a row.                                                                              | Follows for the order of a row. Differs by drawing cards, as the feed does (option B follows).     |
| [Apple: Notifications](https://developer.apple.com/design/human-interface-guidelines/notifications)                       | A badge only counts unread notifications and is kept up to date; do not build something that mimics a badge. Nothing on an inbox inside an app.                                                                                          | The dot is no count and no badge shape with a number. The count belongs to the page and the badge. |
| [Apple: Managing notifications](https://developer.apple.com/design/human-interface-guidelines/managing-notifications)     | Nothing on rows.                                                                                                                                                                                                                         | Not touched.                                                                                       |
| [Material 3: Lists](https://m3.material.io/components/lists/guidelines)                                                   | Same position for visuals and primary text in each item, a circular avatar for a person and a rectangular image for a video, supporting text of one to three lines, gaps for contained lists, the primary action takes most of the item. | Follows: disc for a person, rectangular frame for a video, one second line, gaps between cards.    |
| [Material 3: Badges](https://m3.material.io/components/badges/guidelines)                                                 | A small badge is a plain circle for an unread notification, on navigation items and icons, in the default color.                                                                                                                         | The dot is that shape, used on a row and not on an icon: a small step outside what the page names. |
| [NN/g: Indicators, validations and notifications](https://www.nngroup.com/articles/indicators-validations-notifications/) | Unread is an indicator that shows on a condition, such as bold unread mail. Web and desktop too.                                                                                                                                         | Follows.                                                                                           |
| [NN/g: Visual indicators](https://www.nngroup.com/articles/visual-indicators-differentiators/)                            | People find a marked item faster when the marker differs in color and shape than by text or color alone. Tested on mobile pages.                                                                                                         | Follows: tint and dot, never the tint alone.                                                       |

Pages opened that say nothing on a row: Apple's Tab bars, Toolbars and Privacy, NN/g's Push notification, Permission
requests and Empty states, Android's notification permission page. They matter for the page and the offer, and the
follow-up issue for the page names them.

Other apps, from public sources only: Strava's help says its inbox is a bell at the top right of the Home tab; Slack's
help says its Activity view has a numbered badge for unread entries and marks an entry read when it is answered or
cleared; GitHub's docs say its inbox icon has a dot for unread and that a press on an entry opens the conversation.
None of the three describes how a row looks. Nine further help and store pages did not open or say nothing. How an
unread row looks in Strava is worth a look on the phone, which only the user can ask for.

### Differences from the PWA's row

| #   | PWA                                                                                                                             | Native row                                                                                                                                                               | Kind       |
| --- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| 1   | A border around each card                                                                                                       | No border, the card's shade on the page, as in the native feed                                                                                                           | on purpose |
| 2   | The time at the right of the sentence                                                                                           | The time on the second line, as in the native feed                                                                                                                       | on purpose |
| 3   | The whole sentence in semibold                                                                                                  | Regular text with the names in bold, as in the native feed                                                                                                               | on purpose |
| 4   | Unread: tinted border and ground                                                                                                | Unread: tinted ground and a dot, and "Unread" for a screen reader                                                                                                        | on purpose |
| 5   | The avatar 34 px: up to two initials on a solid disc                                                                            | The app's disc, 40 pt: one letter on a tinted disc, as in every native row                                                                                               | on purpose |
| 6   | The region on a line of its own below the sentence, and only where no entity row follows, whose breadcrumbs name it             | The region starts the second line, before the time, on every row of a reader in more than one region: the native row of a thing names areas and blocks, never the region | on purpose |
| 7   | The thing as the PWA's entity row with its breadcrumbs. An ascent shows the badge of how it went at the right, beside the grade | The thing as the native feed's row of a place: kind, name, where it lies, grade and stars. An ascent starts with that badge, as an ascent in the native feed does        | on purpose |
| 8   | The header is the link, the entity row a link of its own                                                                        | The same                                                                                                                                                                 | same       |
| 9   | A video's tile at the start of a ready video's row                                                                              | The same, as a frame                                                                                                                                                     | same       |
| 10  | A symbol for a favorite, a removal and a report                                                                                 | The same three symbols                                                                                                                                                   | same       |
| 11  | No entity row for a role change, an accepted invitation, a deleted ascent, a removal or a report                                | The same                                                                                                                                                                 | same       |
| 12  | A thing that is gone: a trash symbol and the kind's word                                                                        | A trash symbol and "Route deleted" (the existing messages per kind)                                                                                                      | on purpose |
| 13  | The time as "2 hours ago" or a date                                                                                             | "2 hours ago" today and the time of day on an older day, as in the native feed. It reads right only below a day heading, which the page brings                           | on purpose |
| 14  | A notification about a person (a comment on an entry about a member) shows that person as a row                                 | No row: the sentence alone, as the native feed draws entries about people without rows, and the app has no page of a person to open yet                                  | on purpose |

Each "on purpose" line is a question to the user at the first look.

### Parts, and what each one extends

- `apps/native/src/feed/entry/sentence/EntryHead.tsx` (new, taken out of `FeedEntry.tsx`): the row of picture and words.
  It takes the picture as `lead`, the sentence's `parts`, the `detail` line, what a screen reader says, `onOpen`, `closes`
  and an optional `mark` at the end of the first line. `FeedEntry` keeps its avatar button, its claim and its layout
  spring and passes them in. `ENTRY_SPACE` and `CLOSE_ROOM` move with it, so `edit/EditEntry.tsx` and `edit/EditLine.tsx`
  import them from there. The feed's stories must look the same before and after.
- `EntryCard` takes an optional `ground`. Its color already changes by a transition that is 0 under reduced motion.
- `apps/native/src/theme/roles.ts` gets `mixed(ground, tint, share)`, which reads the first six digits of each color as
  `tintWash` does (Android's end in their alpha) and replaces the private `washed` of `roles.test.ts`: one opaque color, since a see-through wash as the
  card's ground would lie on the page and not on the card. The unread ground is the card's color with a small share of
  the tint.
- `apps/native/src/feed/place/PlaceLink.tsx` (new, taken out of `PlaceItem.tsx`): the link to a place, from the entity
  and its reference. It takes an optional `leading` (in place of the kind's icon) and `label` (what a screen reader
  says). `PlaceItem` stays that link with the reactions below. For an ascent the label comes from the feed's
  `spokenAscent`, with where the route lies.
- `profile/Avatar` takes an optional `icon` for the disc of nobody, which a notice that no person signs uses.
- `apps/native/src/inbox/row/InboxRow.tsx` (new): `EntryCard` with the unread ground, `EntryHead`, and `InboxAbout`.
- `apps/native/src/inbox/row/InboxLead.tsx` (new, private to the folder): `Avatar` for a person or with a symbol, or the video's frame through the media folder's image parts.
- `apps/native/src/inbox/row/InboxAbout.tsx` (new, private): below a `RowLine`, the feed's `PlaceLink` for a thing that
  exists, with the `TypeBadge` as `leading` for an ascent. For a thing that is gone: a trash symbol and the existing
  message of its kind in gray (`routes_deleted`, `areas_deleted`, `blocks_deleted`, `ascents_deleted`), not a link.
- `apps/native/src/inbox/row/words.ts` (new, with a Node test): the sentence's parts through the shared `splitSentence`
  and the app's `messageByKey` (in bold: the actor and the named thing), the second line (the region where the view has
  one, then the time through the feed's `whenOf`), what a screen reader says (the feed's `spokenEntry`, after "Unread"),
  and the gone thing's message by kind. It reuses the feed's `SentencePart`.
- The row's input is a plain `InboxRowView`: id, what stands at the start (a person's name, a symbol or a file), the
  message key and its values, the region's name or none, when, unread, and the thing it is about or none. That thing is
  the reference of its row, which is a route, a block, an area or an ascent and never a file or a person (for a ready
  video what the video hangs on, as the shared `fileParent` answers it), and the feed's `FeedEntity`, absent once it is
  gone. A notification about a person has no such thing: its row is the sentence alone. The follow-up that reads the
  inbox maps a stored notification to it, and it alone decides whether a reader has more than one region: the row shows
  the region whenever the view has one.

Reads and writes: none. No synced stream, server read, mutator, remote function or schema change.

### What a person can see change, and how it moves

| Change                                     | Motion                                                                                          |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Unread turns read: the ground              | The card's color transition (the feed's `FADE`), at once under reduced motion                   |
| Unread turns read: the dot                 | Opacity over the same time, at once under reduced motion. It keeps its place, so nothing shifts |
| A press on the words or on the thing       | `PressableRow`'s own answer, as everywhere                                                      |
| The actor's name arrives                   | The placeholder gives way to the sentence, as in the feed (`LoadingText`)                       |
| The video's frame loads                    | None: it shows once loaded, as in the media tiles (`VideoPoster` has no fade)                   |
| A row appears, leaves or moves in the list | The page's, with the card's layout spring. Not part of this change                              |

No vibration: nothing in a row is an action with a result to report.

### Where it lives

`apps/native/src/inbox/` is new, beside `feed/`: the inbox is a surface of its own, and `src/push/` holds the phone's
registration, not a screen. `row/` holds four modules; the page and the data get their own subfolders later.
`apps/native/.claude/rules/guidebook.md` gets `src/inbox/**` in its paths, so the card's rules reach the inbox too.

## Risks / Trade-offs

- [Taking the head out of `FeedEntry` changes the feed] → The stories of `FeedEntry`, `PlainEntry`, `RowsEntry` (its claim)
  and `EditEntry` (its closing arrow) are compared before and after on both systems with the same device and settings, and
  must be identical.
- [The view type is guessed before the data exists] → It holds only what the PWA's row reads from `NotificationListItem`
  and `caption.ts`, so the follow-up maps one to the other without changing the row.
- [The user may prefer option B] → Only `InboxRow`'s frame would change; the lead, the words and the row of the thing
  stay.
- [A dot of the tint on a tinted ground may be too weak, and the gray second line weaker than on a plain card] → Checked in
  light and dark on both systems; the dot needs 3:1 against the tinted ground, and the share of the tint stays small
  enough that the gray line keeps the contrast it has on a plain card to within a tenth.
