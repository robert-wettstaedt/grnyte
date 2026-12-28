# Design

## Context

`changeViews` in `packages/shared/src/entities/feed/event/change/change.ts` decides what each change says and returns message keys and raw values. The device already holds the old and new values (`toChange` in `apps/native/src/feed/data/event.ts`). All reads are the synced streams the feed reads today. There is no write and no schema change.

## Checked before building by hand

| Option                                     | Result                                                                                              |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| `Sheet` (`ui/sheet/Sheet.tsx`, Expo UI)    | Used, with `tall`: the system's sheet on both, half the screen first, and a list in it scrolls      |
| A list that opens in place (`ToggleRow`)   | Drawn as a sketch. Turned down: a long list pushes the feed down                                    |
| Expo UI `DisclosureGroup`                  | iOS only, and it opens in place too                                                                 |
| Expo UI `List` with `LabeledContent`       | iOS only, and grades, stars and ascent types are React Native views                                 |
| `RoundButton`, `groupRow`, `GROUP_HEADING` | Used: the close button comes with `Sheet`, the rows and the headings look as on the app's own pages |

| Page                                                                                                      | What the design takes from it                                     | Difference                                                                                                          |
| --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| [Apple: Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)                     | Half the height first, a grabber, closes with a swipe or a button | The close button stands at the trailing edge, as in every sheet of the app                                          |
| [Apple: Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | Label at the start, value at the end, a heading per place         | None: the button row has no arrow, which Apple keeps for the next level of a hierarchy, and its words have the tint |
| [Material: Bottom sheets](https://m3.material.io/components/bottom-sheets/guidelines)                     | A modal sheet for more about what is on the page                  | A close button besides the handle, as in every sheet of the app                                                     |
| [Material: Lists](https://m3.material.io/components/lists/guidelines)                                     | Rows with a gap, trailing text for the value                      | The value may be longer than Material's trailing text; it then stands below the label, where supporting text stands |

## Decisions

1. **The changes are part of the entry's view.** `viewOf` adds `changed`: per place its key, its name and its `ChangeView`s. A new `feed/change/changed.ts` holds the rule. It leaves out an import (`kind === 'batch'`), as the web does, and the kinds of #1728 before `changeViews` runs, so no long texts are compared on a sync. #1728 decides when to compare them. "Place" here is also an ascent or a member. A place that was deleted is no longer on the device: its name then comes from any of its lines through the shared `headlineEntityName`, which only a rename has, and else reads "Unnamed", as the sentence of the entry does.
2. **`changed` is an optional field.** `viewOf` stays generic and returns `EventCardView<E>` with `changed?`; `FeedView` in `feed/rows/entity.ts` is that for `FeedEntity`. `withWishes` spreads a view, so `changed` survives a reaction.
3. **Values in words apart from the look.** `feed/change/values.ts` turns a `ChangeView` into `{ before?, after }`, each a list of parts (`text`, `unset`, `grade`, `stars`, `type`, `link`) that all carry their text. The row draws the parts, and the screen reader reads their text. Both sides: the new message `events_changeSpoken`, "Name: from Alte Kante to Neue Kante". One side only (a merge, a tag, a removed file): the label and the text that is drawn, with no new message. A grade that has not arrived is left empty, never "Not set".
   Used as they are: `messageByKey`, `dayDate` (needs `now`), `formatCelsius` and `formatHumidity`, `ratingWords`, `ASCENT_TYPES`, `GradeTag`, `Stars`, `TypeBadge`, `openLink`. New: a role's label, which the app has nowhere yet, over the messages the web's `roleLabelFor` uses.
4. **A stored name is read by one rule.** The writers store a marker for a row without a name. `readStoredName(value, nameOf)` moves to `packages/shared/src/entities/feed/event/change/storedName.ts` with the marker; the web's `storedName.ts` keeps its two exports and calls it. The app passes its own `displayName` (`sync/refusal.ts`).
5. **The button is a row, the list a sheet.** `ChangesRow` is the last row of the entry's box: icon and "Show changes", in the tint on iOS and as a plain list row on Android, where Material keeps an icon at the end for a status. It keeps `open` and renders `ChangesSheet`, as `ReactionBar` does with `Reactors`. The sheet's title is "Changes" (a new message), always `tall`, so no rule has to guess a height. The rows are a `ScrollView` with `nestedScrollEnabled`.
6. **Every place has its heading in the sheet**, also a single one: the sheet covers the entry that names it.
7. **A change row** has the label at the start and the values at the end: old value muted, arrow, new value. What does not fit beside the label goes below it, and long values wrap. It is one element for a screen reader, with the drawn parts hidden from it (`UNSPOKEN`). A source row is the exception, because iOS cannot reach a link inside one element: its label is one element and each side with a link another.
8. **Where the button stands:** in `RowsEntry` after the rows and after "show more"; the row above it then is no longer the last of its group, so `MoreRow` takes `last`. In `PlainEntry`, which has no box, it is a box of its own between the photos and the reactions. A quiet line (the one-line form of `EditEntry`) opens into the entry first.

## What the person sees change

| Change                                          | How it moves                                                               | Reduced motion   |
| ----------------------------------------------- | -------------------------------------------------------------------------- | ---------------- |
| The sheet opens, grows, closes                  | The system's own motion                                                    | The system's own |
| The press on the button                         | iOS shades the row, Android ripples, as the row above it                   | The same         |
| The button comes with a sync, or goes           | Comes in with `fadeInLate`, as a row of the entry; goes at once            | At once          |
| The row above loses or gets its round corners   | At once, as today when a row joins the entry                               | At once          |
| What stands below the button                    | Moves with `spring`, as today                                              | At once          |
| A sync changes the list while the sheet is open | At once: rare, and the reader did not cause it. The sheet keeps its height | At once          |
| A quiet line opens                              | As today; the button is part of what it opens                              | As today         |

## Compared with the web

Kept: one button, its words, never open by itself, no changes for an import, the source as a link, "Not set". On purpose: the list is a sheet and not in the card; the button is a row of the box and not beside the reactions, and it never says "Hide changes"; no icon per change and no chips around plain text; place names above the changes.

## Risks

- `changeViews` has not run on a device yet. This part does not compare texts.
- The sheet lives in a row of the feed's list. Taken away while it is open, it goes without its motion. `Reactors` has the same limit.
- On iOS the sheet's glass turns white at full height, where white groups vanish. `Sheet` gets `grouped`: Apple's grouped background instead of glass, with the lighter group and line that Apple uses on a sheet in dark (`useSheetGroupColors`).
