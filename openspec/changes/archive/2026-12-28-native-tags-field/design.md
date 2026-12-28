# Design

## Context

- `PageField` (`apps/native/src/forms/fields/page/`) is the form's row that opens a page: a label, up to three lines of
  text, the note and an arrow.
- `TagList` (`apps/native/src/map/explore/filter/lists/`) draws the filter's tags with `selectable`, but takes the filter's
  draft. `ClimberList` beside it uses `selectable` too.
- `FormBody` is a form page's ground, width and insets: SwiftUI's `Form` on iOS, a React Native scroll view on Android.
- The web's `RouteTagsInput.svelte` shows the region's tags in stored order, then those of the route that the region no
  longer has. A tag taken off there that the region has removed is gone at once.

## Checked before building

| Page or option                                                                                            | What it says                                                                                      | Here                                                                                                                  |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| [Apple, Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | A list of options highlights the row briefly, then adds a checkmark                               | Followed                                                                                                              |
| [Apple, Modality](https://developer.apple.com/design/human-interface-guidelines/modality)                 | One path through a modal's pages, no button on them that looks like the one that closes the modal | One page deep. X and checkmark as in Apple's Calendar, whose page for a weekly repeat has the same list of checkmarks |
| [Material, Lists](https://m3.material.io/components/lists/guidelines)                                     | Several choices: checkboxes, and the row shows that it is selected as well                        | Checkbox followed. The row's own fill and shape do not change: Expo UI's list row has no selected state               |
| [Material, Checkbox](https://m3.material.io/components/checkbox/guidelines)                               | Several related options in a list; the state shows at once                                        | Followed                                                                                                              |
| Expo UI `FieldGroup.Section` with `ListItem`                                                              | The system's grouped list on both                                                                 | Taken                                                                                                                 |
| Expo UI `Checkbox` (Compose)                                                                              | Material's own, with its own motion. Without `onCheckedChange` it takes no touch                  | Taken on Android, at the row's end                                                                                    |
| Expo UI chips in a `FlowRow`, as on the web                                                               | Compose only: Expo UI has no SwiftUI row that wraps                                               | Not taken                                                                                                             |

## Decisions

- **The row is `PageField` with the tags as its text**, joined by commas: a tag cannot contain one. No second row that opens
  a page.
- **The list is shared as `TagSection`**, a whole `FieldGroup.Section` that takes `tags`, `chosen` and `onToggle`. On Android
  Expo UI shapes only the `ListItem`s that are the section's own children, so single rows cannot be the shared part. The
  filter wraps it in its `SheetForm`; `TagsPage` is what stands in a form's `FormBody`: the section alone on iOS, inside a
  Compose `Host` on Android.
- **The bar comes with #1734**, as it did for the page of a long text: nothing here would import it, which `lint:unused`
  refuses. It is `FormScreen` around `TagsPage`: an X and a checkmark on iOS, the back arrow and "Done" on Android, the
  choice kept to the page until Done and `useLeaveGuard` before it is dropped, as `TextStep` does. "Tap all that fit" is its
  `subtitle`; the stories show it the same way.
- **The list is sorted by the shared `allTags`**, as the map filter's is: a region cannot order its tags, so the stored order
  says nothing. It joins the tags of the region with those the page was opened with and those chosen now. So a removed tag
  stays while the page is open, also after it is taken off, and none can be chosen without being in the list. A form that
  passes the route's stored tags with the region's keeps it for longer.
- **`toggled(chosen, tag)`** answers sorted too, so the row reads as the page does. The save compares tags as a set.
- **`selectable` moves from the filter's `rows/` to `forms/fields/tags/`**: `map/` imports from `forms/` already, and nothing
  in `forms/` from `map/`. On Android it gets the checkbox as `toggleRow.android.tsx` has it: `toggleable` with the role
  "checkbox" on the row and a Compose `Checkbox` that takes no touch. TalkBack then says "checked" or "not checked". The
  filter's tags and climbers change with it.
- **On iOS its checkmark takes the tint and the body text style**, as the system's own: it was black and stayed small beside
  large text. The row always carries one modifier, with or without the "selected" trait: with a list that came and went, a
  row lost its name in the accessibility tree once it was chosen a second time. The checkmark is always there, clear while
  the row is not chosen, so that a long name does not wrap anew with a tap.
- **`TagsPage` hands `onChange` a change, not a list**, as a state's setter takes it: a second tap before the next render
  would otherwise start from the old list and undo the first.

## Compared with the web

| Web                                        | Here                                                       |
| ------------------------------------------ | ---------------------------------------------------------- |
| Chips in the form                          | On purpose: a row and a page, as the issue asks            |
| "Tap all that fit"                         | The same line above the list, also once some are chosen    |
| "2 selected"                               | On purpose left out: the row names the tags                |
| No "Optional"                              | On purpose: every optional field of the native app says it |
| A removed tag is gone once it is taken off | On purpose: it stays while the page is open                |
| Tags in stored order                       | On purpose: sorted, as in the map filter of both apps      |

## State changes the reader sees

| Change                       | How it moves                                                                              |
| ---------------------------- | ----------------------------------------------------------------------------------------- |
| A press on the row or a tag  | The system's own highlight or ripple                                                      |
| A tag is chosen or taken off | Android: the checkbox's own motion. iOS: the checkmark is there at once, as in the system |
| The page comes and goes      | The stack's own push, from the form that uses it                                          |
| The row's tags change        | No motion: it happens behind the page. The row's height follows                           |
| "Reduce motion" is on        | The checkbox and the push follow the system's setting by themselves                       |

## Risks / Trade-offs

- [Many tags do not fit in the row's three lines] The text ends in "…", the page has them all, and a screen reader hears
  the whole text.
- [The filter's look changes on Android] The filter's stories show it, and it is checked with the field.
