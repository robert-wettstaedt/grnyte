# Design

## Context

`useFeed({ away, inFront })` (`src/feed/data/useFeed.ts`) gives the page everything: `views` (one per entry), `state`, `newCount`, `hasMore`, `cut`,
`arriving`, `failed`, and the actions `acknowledge`, `loadOlder`, `react`, `retry`. `AscentEntry` and `FeedEntry` draw an entry.
`AscentList` and `AscentsScreen` are the model: a list that only draws, with stories, and a screen that reads and passes it in.

Words of `useFeed`: the **mark** is the newest event the reader has caught up with. It is first set once everything has synced while the page is in front, or when the reader leaves the top before that; from then
on, newer events wait and are counted in `newCount`. The **horizon** is where the device's events end: it holds the newest 100 of each kind and region.
`cut` says that the list ended there. A **bar** is the reactions of one event, its **chips** are the emoji in it.

All reads are synced streams through `useFeed`. The writes are the two it already queues: a reaction and the read mark. No schema change.

## Guidelines

| Page                                                                                                            | What it says                                                                         | What the feed does                                                                                 |
| --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| [Apple: Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)       | Headers and space separate groups                                                    | A heading for each day                                                                             |
| [Material: Lists](https://m3.material.io/components/lists/guidelines)                                           | Dividers only where a stronger separation is needed; keep lines at a readable length | No lines on Android, only space; the shared column of 672                                          |
| [Material: Divider](https://m3.material.io/components/divider/guidelines)                                       | Space alone is acceptable between items                                              | As above. On iOS the frame draws its hairline                                                      |
| [Apple: Progress indicators](https://developer.apple.com/design/human-interface-guidelines/progress-indicators) | Update by itself; a refresh control is an addition to that                           | Live, no refresh control                                                                           |
| [Material: Loading indicator](https://m3.material.io/components/loading-indicator/guidelines)                   | Pull to refresh suits lists with frequent updates; under 200 ms show no indicator    | No refresh control; no indicator while older entries load, which takes about 70 ms from the device |

No deviation. A pull could not fetch anything that the open connection does not already deliver, so it would only pretend.

System and library options checked: React Native's `FlatList` through Reanimated, as `AscentList` uses it, because the entries differ in height and
number and Expo UI's `List` is not virtualized. `SectionList` has no animated version with `itemLayoutAnimation`. The pill, `ContentNotice`,
`RowPlaceholders` and `ActionButton` exist.

## Compared with the web's feed

| Web                                                                                  | App                                                                                            |                                                                      |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Filters, comments, "Show changes"                                                    | None                                                                                           | On purpose, later issues                                             |
| An edit is one quiet line that opens                                                 | Plain frame without a bar while nobody reacted                                                 | Until #1580                                                          |
| Photos and the pin of a new block in every card, a row for each place                | Only in the ascent card                                                                        | Until #1579                                                          |
| Every card has a bar, entries without a row included                                 | The same, except several rows without a reaction                                               | Until #1579 gives them rows                                          |
| Reactions of climbs behind "2 more" stand below the session                          | None until that line opens                                                                     | On purpose: they looked like the session's own. #1614 opens the line |
| "Load older" reads on from the server                                                | Ends at the horizon                                                                            | Until #1616                                                          |
| At the end without a connection: "Older entries need a connection"                   | At the horizon, with or without one: "Only the most recent entries are stored on this device." | On purpose: with a connection the web's text would be wrong here     |
| A day's heading in capitals                                                          | First letter large                                                                             | On purpose: neither platform sets headings in capitals               |
| The viewer pages through the photos of the whole list                                | The same                                                                                       |                                                                      |
| New events appear in the list until everything has synced, then wait behind the pill | They also wait once the reader has scrolled down                                               | On purpose: decision 8                                               |

## Decisions

1. **Two components.** `FeedList` draws entries, headings, the end and the notice from props and has stories. `FeedScreen` calls `useFeed`,
   offers to the pill and says where things lead. It needs the account's database, so it joins `NO_LOOK` in `stories.test.ts`. As on the ascents
   page: `useBarInset()` below, a `SafeAreaProvider` around the list, and the large iOS title that the route sets today.
2. **`items.ts`** turns `views` into the list's lines: a heading before the first entry of each `calendarDay(createdAt)`, then the entries. An
   entry is `last` before a heading and at the end, so that iOS draws no line there. A heading's key is its day, an entry's key its
   view's `id`. The heading's text comes from `dayAgo(day, now)` when it is drawn, so "Today" becomes "Yesterday" after midnight. `dayAgo` answers
   "today", so `headingOf` makes the first letter large.
3. **Which look.** `isAscents(view)`: not an import, the view has rows, and each row's `ref.type` is `ascent`. Then `AscentEntry`, else `PlainEntry`.
   `FeedCard` (`src/feed/card`) chooses, for the page and its stories, with the rules beside it in `target.ts`.
   An import is a view whose headline is `events_groupImport`: its one row names the region but its `ref` is the newest thing that was imported.
4. **`PlainEntry`** (`src/feed/entry`) is `FeedEntry` with reaction bars. `barsOf(view)` in `src/feed/entry/bars/bars.ts` gives every bar, as one can have its bubble open when its last reaction goes, and says which offer the button: with one row that row's bar, and
   without rows the first of `view.bars`, each also when nobody reacted, so that one can be the first. A `compact` view shows none, it has no reaction
   by definition. Every other bar shows only with a reaction, so that none is hidden.
5. **Where an entry leads.** `targetOf(view)`: an entry that is no import and has exactly one row, whose thing still exists, leads to it. `area` and `block` open on the
   map with the place's key (`area-12`), `route` opens its page in the Feed tab and `user` calls `notYet('user-page')`. Everything else leads nowhere. `FeedEntry` gets
   an optional `onOpen`, which makes the sentence and the line below a link: role `link`, the same pressed look as the avatar. The avatar's
   `onPerson` calls `notYet('user-page')`, a climb's `onRoute` opens the route's page.
6. **Opening on the map**: `useShowOnMap`, which the route's page uses too: `open(key)` and `moveTo(HALF)`, as the last place can be lowered or full (Android brings up a new sheet there, which starts at that height), then `router.dismissTo('/explore')`, as `app/index.tsx` does. `navigate` would put a second map on top of a page that
   is open in the Explore tab. The provider is above all tabs, and the map brings its sheet up once it is in front. The link
   `/explore/place?open=` is not used: on a tablet the place stands in a panel, and there is no sheet to push. The place joins the ones that are open on the
   map, as one opened from its list does: Back in the sheet leads to the one before.
7. **Entries come in only while the list is at its top**, so nothing moves under what one reads, and no signal is needed for when they have arrived.
   - The pill offers `m.feed_newActivity({ count })` with the icon `arrow-up-down`, as on the web. While `arriving` it offers "Loading…", a constant as in
     `explore/index.tsx`; an action outranks it.
   - A press at the top calls `acknowledge()`. Further down it scrolls to the top, and `acknowledge()` follows when the list gets there. A finger that stops the
     scroll ends the wait, and the pill stays.
   - `useTop` (`src/feed/page/useTop.ts`) holds this: the list's ref and scroll handlers, `atTop`, `toTop()`, and `whenReached(then)`, which the page calls while it renders. On iOS the top is not 0 but minus the
     room of the bars as they stand, so from further down the large title stays folded, as after a second tap on the tab (`useSafeAreaInsets` inside the list's `SafeAreaProvider`).
8. **The first sync.** Until the mark is set, entries that arrive go straight into the list. So the mark is also set when the reader leaves the top: `useFeed` takes
   `away`, and `isFirstLook` is true as well once stored entries show, the page is in front and `away` holds. What is newer and still
   arrives then waits behind the pill. When a long sync moves the horizon above the mark, the list would be empty beside a pill full of news: then `useFeed` takes the new ones in by itself. The web sets its
   mark only after the sync; there the browser keeps the place of what one reads.
9. **The end of the list**, `endOf` in `items.ts`: nothing while a notice or placeholders stand there; with `failed` the text `m.error_generic_title()` and a button `m.common_retry()`; else with
   `hasMore` the button `m.feed_loadOlder()`; else with `cut` the new text `m.feed_mostRecentOnly()`: "Only the most recent entries are stored on this device." /
   "Auf diesem Gerät sind nur die neuesten Einträge gespeichert."; else nothing.
10. **States.** `loading`: `RowPlaceholders lead="avatar"` in a `LoadingScreen`. `empty`: `m.feed_empty()` and `m.feed_emptyBody()`. `failed` and `notDownloaded`: the
    same texts as the ascents page, whose `noticeOf` holds them today. They move to a shared `readNotice` in `src/ui/notice`. The notice is read out only while
    the page is in front.
11. **A reaction that cannot be stored** rejects `react`. `FeedScreen` shows an error toast with `m.error_generic_title()`, as a failed action of a toast does.
12. **Samples.** The sample forms and their links on the tab are gone since #1577, so nothing moves.
13. The temporary page `feed/[id].tsx` stays until the page of a single event replaces it, because `links.test.ts` uses it.

## What moves

| Change the person sees           | How it moves                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------- |
| Loading to entries               | At once: the first entries take the placeholders' place, as on the ascents page       |
| Notice appears                   | Fades in (`ContentNotice` does it)                                                    |
| "N new" appears and leaves       | Slides from the top (the pill does it); its count changes at once                     |
| New entries (always at the top)  | They fade in, the older ones move down with the shared spring (`itemLayoutAnimation`) |
| A press on "N new" further down  | The list scrolls to the top, animated, then the entries come in as above              |
| Older entries                    | At once below the last one, where nothing is in the way                               |
| The end of the list changes      | At once: it stands below what just came                                               |
| An entry opens or closes a climb | As built in the ascent card; the entries below follow with the same spring            |
| A reaction                       | As built in the reaction bar                                                          |
| "Today" becomes "Yesterday"      | At once, it is only a word                                                            |
| Pressed entry                    | Opacity while the finger is down, like the avatar                                     |

With reduced motion everything is at once, the scroll to the top included.

Only a new entry fades in, never one that is drawn because the reader scrolled to it. `FeedList` remembers the time of the newest entry it first showed, and gives
`entering` only to entries newer than that. One that the list draws again later does so outside of what shows.

## Risks

- Drawing the first screen took 1.2 s in the development build. Measured again without development checks; if it is still slow, `initialNumToRender` comes first.
- A long way to the top takes a moment, during which the pill stays. The recording shows whether that reads well. The way out is to jump close to the top first.
- An event older than the mark that arrives late, as after joining a region, still comes into the middle of the list. A horizon that moves up can also shorten its end. Both are rare.
- A climb that was opened closes again when the list lets go of its entry far outside of what shows. Accepted: the list keeps ten screens on each side.
