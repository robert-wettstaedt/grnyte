# Design

## Context

`FeedCard` (`apps/native/src/feed/card/`) draws an entry whose rows are all ascents with `AscentEntry` and every other one with `PlainEntry`: the frame
(`FeedEntry`) with the sentence and the reactions (`barsOf`). `eventCard` in `packages/shared` gives each view all its `rows` (the entry shows four and
opens the rest behind a line, `cutRows`), its `files`, its `tier` and its `bars`. A row has a `ref`, an `entity` (`FeedEntity`), a `state` (`tombstone` once the thing is gone) and
a `bar`. An upload's row is the thing the file hangs on, and ascents never share a view with another type, because a session holds ascents only.

`toEvent` (`feed/data/event.ts`) builds the entity from the stored card. The card already nests an area's parent, a block's area, and a route's block with its area.
Reads stay `useFeed`'s local statement, writes stay its reaction mutator. No schema change.

## Decisions

1. **Which entry.** `card/target.ts` gets `isPlaces(view)`: not an import, every row an area, a block or a route that is still there, and not a plain upload. An upload has the `headline.key`
   `events_fileUploaded` for one file and `events_groupUploads` for several. One that the community made a favorite (`accolade`) does count as places, because the claim needs the box. Those views use the new `PlaceEntry`, everything else stays
   with `PlainEntry`. `tier` is the shared rule for how much room an entry gets: `compact` is an edit nobody reacted to or commented on. So a parking pin, a removed photo and an edit with a reaction or comment get the row too, as on the web.
   `FeedCard` leaves a `compact` one with `PlainEntry`. One that had the row keeps it when its last reaction goes: the bubble in it can still be open.
   "Still there" means that the row's entity has `places` (decision 3), not that `state` is `entity`: files keep syncing after their place is deleted, and such a file gives its place an entity with an empty name. Without `places` an entry stays with `PlainEntry`,
   and `leadsTo` leads nowhere, which also stops the sentence of an upload from opening a deleted place. So no row is ever drawn for a deleted thing. Without an upload it leaves its group anyway, because its parent
   no longer syncs with it, and becomes an entry of its own.

2. **The row.** `feed/place/PlaceItem.tsx`, one line of a group: the icon of its kind in the 24 wide column of a climb's badge (`kindOf` from `ui/kind/kind.ts`), the name (16, semibold), stars and grade at the
   end (`Stars`, `GradeTag`), an arrow to the right (`chevron-right`, as in the map's `PlaceRow`), and below it where the thing lies (13, muted). With large text the marks wrap below the name, as in `Climb`.
   Corners, gap and line come from `groupRow` and `SEPARATOR`. The part above the reactions is one link for finger and screen reader; the bar stands below it as a sibling, not
   inside, so that no button lies in a link.

   Alternative: `ResultRow` of the search. Rejected: it has the marks on two lines, a line of its own at the page's width, no corners and no room for reactions. `OpeningRow`: it opens in place, and there is nothing
   to open here. `ListItem` and `List` from Expo UI: each row would be a native host inside a scrolling list, and neither holds the reaction bar.

3. **Where it lies.** `FeedEntity` gets `places?: string[]` and `sector?: boolean` (an area whose `type` is `sector`). `places` holds the names around it, the nearest last, and is an empty list for an area at the top: the area's parent, the block's area, or the
   route's area and block. An unnamed block is called by its number (`displayName`), an area without a name is left out. `whereOf(row, view)` in `feed/place/rules.ts` joins them with commas. In an entry about
   several it says nothing if the nearest one is the view's `entityName`: the sentence names that place already. Only "removed photos" names none, so there each row says it. No region name: the feed names regions nowhere else.

4. **The entry.** `feed/place/PlaceEntry.tsx`: `FeedEntry`, `PhotoStrip` with the view's files (a route that was added together with photos), the rows, and below the box of a single one its reactions (`EntryBars`). With a claim the photos
   follow the rows, as in `AscentEntry`. The sentence is no link, as there: the rows are. The frame around them (the claim, the photos before or after the rows, the box, the line for what is left out, the
   bars below) is the same for ascents and becomes `feed/entry/RowsEntry.tsx`, which takes `renderRow`. `ClimbGroup` goes, `ClaimStrip` moves to `feed/entry/`, and what the rows of every kind share moves from `feed/ascent/` to `feed/rows/`: the entity, the rules, `PhotoStrip`, and the first line of a row as `NameLine`. The line counts no photos here: all of them are in the strip.
   The rows go through `cutRows` first, as the climbs do, so that the claim stands above the row it is about: "Community favorite" names nothing. `BADGE`, which `Climb.tsx` exports, moves to `ui/group.ts`; everything in the box starts its text there.
   A bar in a row follows `showsAdd(row, false)` from `feed/rows/rules.ts`.

5. **Uploads.** `PlainEntry` draws `PhotoStrip` for the view's files unless the tier is `compact`, and takes `onMedia`. Its sentence is the link to what they belong to, and `barsOf` chooses its reactions, as today.

6. **Where a row leads.** `targetOf` splits: `leadsTo(row)` answers for one row, and `targetOf(view)` for an entry with one, by `leadsTo`. `FeedCard` uses both.

### Checked before building by hand

| Part          | System or library option                                | Decision                                                          |
| ------------- | ------------------------------------------------------- | ----------------------------------------------------------------- |
| Row           | SwiftUI `List` row, Compose `ListItem`, both in Expo UI | By hand, see decision 2. Look and corners are those of the climbs |
| Row of photos | `PhotoStrip` (React Native `ScrollView`)                | Exists                                                            |
| Pin           | `expo-maps`, MapLibre's static snapshot                 | Not in this change, see the proposal                              |

### What the person can see change

| Change                                       | How it moves                                                                                                                                                                                                                       |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A row is pressed                             | iOS: the ground of a pressed row while the finger is down. Android: ripple                                                                                                                                                         |
| A row opens the map                          | The tab changes and the sheet comes up, both by the system, as from the sentence today                                                                                                                                             |
| A reaction appears or goes                   | As in the reaction bar; the row, those below and the entry's end move with the layout spring                                                                                                                                       |
| A sync adds a row to an entry or takes one   | The rows and the entry's end move with the layout spring; the new row fades in                                                                                                                                                     |
| Name, stars, grade or place change by a sync | At once: text that blends is hard to read, and nobody waits for it                                                                                                                                                                 |
| A thing of an entry is deleted               | It leaves the entry. The rest moves together with the layout spring, or is drawn anew at once if the deleted one was the first added, which names the entry. The only one of an entry: the row goes at once and the sentence stays |

With reduced motion everything is there at once (`useLayoutMotion`).

### Guideline pages

| Page                                                                                                      | What it says                                                     | Here                                                                       |
| --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------- |
| [Apple, Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | A disclosure indicator says that a row leads to another view     | Follows                                                                    |
| [Material, Lists](https://m3.material.io/components/lists/guidelines)                                     | A leading icon, a headline, supporting text and trailing content | Follows; the arrow is an addition the app's other rows on Android have too |

### Differences from the web

| Web                               | App                                      |                                       |
| --------------------------------- | ---------------------------------------- | ------------------------------------- |
| A map for a new block             | None                                     | On purpose, see the proposal          |
| A row below added photos          | None, the sentence is the link           | On purpose: it would repeat the name  |
| Every row has the button to react | Only the row of an entry about one thing | On purpose, as in a session of climbs |
| Photos 160 high                   | 150 high                                 | On purpose: as with one climb         |

## Risks

- The owner was shown three sketches: rows in a box (this plan), the same with a map for a new block, and a box only for several things. Another choice changes `PlaceEntry`, not the row, the data or the choice of entry.
- Many photos in the list: checked by scrolling the real feed on the phone and counting late frames, against the page before this change.
