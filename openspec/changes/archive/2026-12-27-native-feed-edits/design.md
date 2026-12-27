# Design

## Context

`eventCard` in `packages/shared` gives each view a `tier`. It is `compact` when every event of the group is an update of an area, block, route or file and nobody has
reacted or commented. `FeedScreen` (`apps/native/src/feed/page/`) draws ascents with `AscentEntry`, places with `PlaceEntry` and the rest with `PlainEntry`. Today a compact
view falls to `PlainEntry` through `isPlaces` in `page/target.ts`, which then leaves out its photos, and `barsOf` in `entry/bars.ts` leaves out its reactions: a full frame with a sentence and nothing else.
All three draw their head with `FeedEntry`, and pass on what they do not use themselves.

The list (`page/FeedList.tsx`, a React Native `FlatList`) moves its items with the layout spring when one of them changes its height. Reads and writes stay as they are. No schema change.

## Decisions

1. **One component decides between line and entry.** `feed/entry/edit/EditEntry.tsx` takes `last`, `now`, `view` and, as `children`, a function that draws the full entry and is told whether to leave
   room for the arrow. `FeedCard` (`feed/card/`) puts it around every entry, not only around edits. The reason: a reaction makes the view `standard`, and taking it back makes it `compact` again. If the page
   chose by tier, the entry would be drawn anew at that moment, and the reaction's bubble would vanish while it is open.

   `isQuiet(view)` in `feed/entry/edit/rules.ts` says whether it may be a line: `tier` is `compact` and no bar of it has a chip. The chips count too, because `withWishes` (`feed/data/wishes.ts`) shows the reader's own reaction
   before it is saved, and only then does the tier follow.

   Two states: `opened` starts as `!quiet` and turns true whenever `quiet` is false, so what was once full stays full until the reader closes it. `edit` turns true once `quiet` was true and stays:
   from then on the entry keeps the arrow's room, so that the sentence does not wrap anew when the arrow goes. The arrow itself is there only while `quiet` is true, or closing would hide a reaction.
   Only an entry that is drawn with a reaction and then loses its last one gets the room late.

2. **The full entry follows its content.** `isPlaces` no longer asks for the tier, `PlainEntry` always shows its photos, and `barsOf` no longer knows `compact`. An opened edit is
   therefore exactly the entry it is once somebody reacted: an edit of one place offers the button to react, edits of several places do not, as with several new places. An edit whose place is gone opens into `PlainEntry`,
   without a link. The edit of a video on an ascent opens into `AscentEntry`.

3. **One button that stays.** `EditEntry` holds a spoken button that is never replaced, as large as the entry and behind it, as in `ToggleRow`. Opened on iOS it is only as high as the first line: there the full size put it after the content. As a line it says the words of `spokenEntry` with the state `expanded: false`,
   opened it is named "Show less" (`common_showLess`, exists) with `expanded: true`. So the focus of a screen reader or keyboard stays on it, nothing has to move it, and the next swipe reaches what has opened: Android orders by place,
   and a small button in the corner would come after the content (measured with TalkBack). Fingers get a second one above the content, hidden from screen readers, with the arrow
   (`ascents/row/opening/Arrow.tsx`), which turns. As a line it covers all of it, opened it is the corner of 48 by 48 at the end of the first line. Each form has its own area below the arrow, or the round ripple of one would become the wide one of the other. The arrow does not move: both forms
   have the same space above, and the line's text shares the middle of the pen and the arrow. `FeedEntry` gets `closes`, which only leaves room for the arrow at the end of its first line.

4. **The line.** `feed/entry/edit/EditLine.tsx`: the pen (`edit`, 16) in the middle of a column as wide as the avatar, then the sentence and what `detailOf` says as one text of 13 in the muted color with bold
   names. It starts where every sentence starts, wraps and is never cut off, as in `FeedEntry`. At least 48 high. It is hidden from screen readers, because the button speaks for it.

   `Sentence` gets an optional `detail`: with it the text is small and gray and ends with the detail. While a name is on its way it is the loading bar in the small size, without the detail, and a screen reader hears "Someone" in the name's place. A second component would repeat how names, unnamed things and waiting are drawn.

   Alternative: the web's line, with the time at its right end. Rejected: beside the arrow there is no room for "2 hours ago" on a phone. `OpeningRow` and its shell `ToggleRow`: rows in a box, whose head stays when they open.

5. **Folders.** `feed/` and `feed/entry/` each hold the seven modules a folder may. `Sentence.tsx` and `words.ts` with its test move to `feed/entry/sentence/`, which makes room for `feed/entry/edit/`.

6. **Clipping.** `EditEntry`'s outer view moves with the layout spring and clips, as `groupRow` does. Otherwise the entry that comes in would lie over the entries below until they have moved. It also draws the line between entries on iOS, for every entry: drawn by the content, it would vanish until the outer view has grown. So `FeedEntry` no longer knows `last`.

### Checked before building by hand

| Part            | System or library option                                       | Decision                                                                                                       |
| --------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Line that opens | SwiftUI `DisclosureGroup` in Expo UI                           | By hand: iOS only, a native host for each line in a scrolling list, and its head stays, while ours is replaced |
| Line that opens | Compose: `ListItem` with `AnimatedVisibility`, both in Expo UI | By hand, for the same reasons. Material has no component for a line that opens                                 |

### What the person can see change

| Change                                 | How it moves                                                                                                                                                                                           |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The line is pressed                    | iOS: the text dims, as every sentence does. Android: ripple                                                                                                                                            |
| The line opens                         | The line fades out (150 ms) while the entry fades in (200 ms) at the same place. The arrow turns with the row's spring. The entry's end and the entries below move down with the layout spring (0.4 s) |
| The entry closes                       | The same the other way round                                                                                                                                                                           |
| The arrow of the full entry is pressed | iOS: it dims. Android: ripple                                                                                                                                                                          |
| Somebody reacts to an opened edit      | As in the reaction bar. The arrow fades out (150 ms) and leaves its room, so nothing else moves                                                                                                        |
| The last reaction is taken back        | The arrow fades in (200 ms). The entry stays full                                                                                                                                                      |
| A sync brings a reaction to a line     | The line grows into the entry as if it had been opened                                                                                                                                                 |
| A sync adds an edit to a line          | Words and number at once: text that blends is hard to read                                                                                                                                             |
| Entries the list draws                 | Nothing: no line and no entry fades in because it was scrolled to                                                                                                                                      |

With reduced motion nothing travels: places and sizes are there at once (`useLayoutMotion`), and the fades stay (`SWAP`).

### Guideline pages

| Page                                                                                                            | What it says                                                                      | Here    |
| --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------- |
| [Apple, Disclosure controls](https://developer.apple.com/design/human-interface-guidelines/disclosure-controls) | A control that points down while its content is hidden and up while it is visible | Follows |
| [Apple, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)             | Controls of at least 44 by 44                                                     | Follows |
| [Material, Lists](https://m3.material.io/components/lists/guidelines)                                           | A leading icon, text and a trailing icon; touch targets of 48                     | Follows |

### Differences from the web

| Web                                                                  | App                               |                                                       |
| -------------------------------------------------------------------- | --------------------------------- | ----------------------------------------------------- |
| Text of two lines at most                                            | As many as it needs               | On purpose: large text must not hide what was changed |
| The time stands at the right end                                     | At the end of the text            | On purpose, see decision 4                            |
| An entry drawn with a reaction becomes a line when its last one goes | It stays full, and gets the arrow | On purpose: nothing shrinks below the finger          |
| The pressed line is replaced with a slide                            | With a fade and the layout spring | On purpose: the motion of all rows in the app         |
