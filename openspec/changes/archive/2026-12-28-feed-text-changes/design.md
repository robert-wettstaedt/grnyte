# Design

## Context

`changeViews` in `packages/shared/src/entities/feed/event/change/change.ts` turns an edit's lines into views. For a text (`kind: 'prose'`) it answers `before`, `after` and `segments`: runs of words that are `same`, `removed` or `added`, from `diffWords` of the package `diff`. `segments` is missing when one side is empty. The device already holds both texts. All reads are the synced streams the feed reads today, and there is no write and no schema change.

Today `changedIn` (`apps/native/src/feed/change/changed.ts`) drops the kinds in `UNLISTED` and calls `changeViews` for the rest while an entry's view is built (`viewOf`), on every sync and for every entry. `ChangesSheet` maps the views to `ChangeRow`.

## Measured

`diffWords` in Node without its compiler, which is the closest to the app's engine without a device:

| Text                           | One small edit | Every word new |
| ------------------------------ | -------------- | -------------- |
| 1,500 characters (300 words)   | 0.4 ms         | 47 ms          |
| 3,900 characters (800 words)   | 0.9 ms         | 333 ms         |
| 7,800 characters (1,600 words) | 2 ms           | 1,339 ms       |

The time grows with the square of the number of changed words. A phone is slower still. No form limits the length of a description.

## Checked before building by hand

| Option                                       | Result                                                                                            |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| React Native `Text` with nested `Text`       | Used: it has `backgroundColor` and `textDecorationLine` for a part of a text on both platforms    |
| Expo UI `Text` (SwiftUI, Compose)            | Not used: the rows of the sheet are React Native views (#1673), and they wrap and grow with those |
| `Markdown`, `CollapsibleMarkdown`            | Not used: they render the stored text, and a marked word can cut through a Markdown sign          |
| `maxEditLength` of `diffWords`               | Used: it gives up on two texts that differ too much, and answers nothing                          |
| `groupRow`, `SEPARATOR`, `Icon`, `TINT_WASH` | Used: the first three are in `ChangeRow`, the last in `Chip`                                      |

| Page                                                                                                      | What the design takes from it                                                                     | Difference                                                                             |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| [Apple: Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | Keep the text of a row succinct: a long text shows only what changed                              | A text that was added, removed or rewritten shows in full                              |
| [Apple: Color](https://developer.apple.com/design/human-interface-guidelines/color)                       | Not by color alone: removed words are struck through. No button color on text that takes no press | The ground of new words is a light violet. The words themselves have the color of text |
| [Material: Lists](https://m3.material.io/components/lists/guidelines)                                     | Label text, and supporting text below it that wraps                                               | Material suggests one to three lines and cuts the rest. A changed text can need more   |

## Decisions

1. **A row works out its own change.** `Changed` carries `lines: CardLine[]` in place of `changes`. `changed.ts` exports `changeOf(line)`, which calls `changeViews([line])` and returns the one view. `ChangeRow` takes the line as `edited` (its `line` is a color) and calls it. The rows are drawn only once the sheet of an entry was opened, so a sync compares no texts for the feed. An entry whose sheet was open once keeps its content, and compares again when a sync brings new lines: rare, and bounded by decision 2. #1749 needs the same: its topos are read when the sheet opens. `prose` leaves `UNLISTED`. The filter in `changedIn` keeps one view per line, so `first`, `last` and the key (`id` and `columnName` of the line) come from the lines.
2. **A limit for the comparison, in the shared rule.** `proseDiff` passes `maxEditLength: 500` and answers `undefined` beyond it. That is a limit on time only: about 250 replaced words, 30 to 60 ms measured the same way. The web draws both texts whole then, as `ProseDiff.svelte` does today without `segments`. Words that only came or only went, in one run, keep their marks at any length: one pass over the words finds them. The app draws such a part in one piece once it has more than 200 lines and gaps, since each piece is a view. A higher limit for such edits would not do, since 300 words that grow to 4,300 new ones would take seconds again.
3. **No new frame.** `ChangeRow` stays the one row. Its line wraps, so what is as wide as the row goes below the label by itself. For a text it draws `ChangedText` there in place of the two values, and #1748 and #1749 can do the same with a map and a photo. `valuesOf` takes the short kinds only.
4. **`change/text/runs.ts` holds the rules of a text**, as plain functions with tests:
   - `runsOf(segments)`: the runs to draw, or `undefined` for a rewritten text, where the unchanged letters are less than a third of the shorter text (a text that was only extended or cut keeps its runs). An unchanged run longer than 160 characters keeps up to 60 characters next to each change, cut between words, with "…" for the rest. A run at the start or the end keeps only the side with the change. A text whose only run is unchanged (only spaces changed) stays whole. Between a removed and an added run without a space there is one, or both words would touch.
   - `spokenText(label, change)`: what a screen reader says. With runs: the label, then the runs in their order, a changed one through `events_changeTagRemoved` and `events_changeTagAdded` ("Removed left, Added low right"). Without: `events_changeSpoken` as for a short value ("Description: from Not set to Bring a brush").
5. **The look.** Label as in `ChangeRow`, the text below it at 16 with a line of 22. Removed: `muted` and struck through. Added: `text` on `tint` at `TINT_WASH`, as one color with an alpha, since a nested text has no layer of its own. Android's colors end in their alpha already, so only their first seven characters are the tint (`tintWash` in `theme/roles.ts`, which `Chip.tsx` takes too). An empty side is "Not set" in `muted`, with the arrow of `ChangeRow` beside it. Text can be as large as the system says: nothing in the row has a fixed height.
6. **No limit on whole texts.** A text that was added, removed or rewritten shows in full, because a removed one stands nowhere else.

## What the person sees change

| Change                                        | How it moves                                                                        | Reduced motion   |
| --------------------------------------------- | ----------------------------------------------------------------------------------- | ---------------- |
| The sheet opens, grows, closes                | The system's own motion, as today                                                   | The system's own |
| The "Show changes" row comes with a sync      | `fadeInLate`, as today. Now for an edit of a text too                               | At once          |
| The marked words                              | They do not: they are there when the sheet opens, and moving words are hard to read | The same         |
| A sync changes a text while the sheet is open | At once, as for the short values: rare, and the reader did not cause it             | At once          |

## Compared with the web

Kept: one merged text, removed words struck through, "Not set", the raw text and not rendered Markdown. On purpose: no "Compare n characters" to press first, because the sheet is already the second press; a long text is shortened; a rewritten text shows both texts whole; new words are on violet and not on green, since the app has no green role; an arrow beside "Not set".

## Risks

- `diffWords` has not run on a device. Task 4.2 looks at a text edit first.
- Android draws the ground of a nested text as high as its line, iOS as high as the font. Checked in the first screenshots.
