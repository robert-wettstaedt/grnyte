# Design

## Context

- The tags field (#1649) has the same shape: `PageField` as the row, `selectable` for a `ListItem` that a tap chooses, and a
  page that stands in a form's `FormBody`. This change is based on its branch, and on `develop` once that is merged.
- The map filter's `ClimberList` shows people across regions with their row ids, for a filter. It cannot add a name.
- `ClimberSearch` is that page's search: the title bar's own on iOS, `PillField` above the list on Android.
- The web's `FirstAscentField.svelte` is chips with suggestions. The save matches by name with case ignored (`climberKey` of the
  shared package), and the reader by their account.

## Checked before building

| Page or option                                                                                            | What it says                                                                                                              | Here                                                                                              |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| [Apple, Search fields](https://developer.apple.com/design/human-interface-guidelines/search-fields)       | Search while typing. At the bottom if there is room, at the top without a bottom toolbar                                  | At the top, as on the map filter's page                                                           |
| [Apple, Searching](https://developer.apple.com/design/human-interface-guidelines/searching)               | A title or a placeholder says what is searched                                                                            | The page's title says it                                                                          |
| [Apple, Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | A chosen option gets a checkmark                                                                                          | Followed                                                                                          |
| [Material, Search](https://m3.material.io/components/search/guidelines)                                   | Bar at the top of the content, gaps between groups, may scroll away with it. On a phone a focused search fills the screen | Differs, approved by the maintainer: the list below filters in place, as on the map filter's page |
| [Material, Lists](https://m3.material.io/components/lists/guidelines)                                     | Checkboxes for several choices, and the row looks selected too                                                            | Differs, approved by the maintainer: the checkbox alone, as Expo UI's row has no selected state   |
| Expo UI `SearchBar`, `DockedSearchBar` (Compose)                                                          | `SearchBar` opens a view of its own, `DockedSearchBar` stays in place                                                     | Not taken: `PillField` stays in place too, and the filter's page has it                           |
| Expo UI chips in a `FlowRow`, as on the web                                                               | Compose only                                                                                                              | Not taken                                                                                         |

## Decisions

- **The row is `PageField` with the names joined by commas**, in the order they were chosen, as the web's chips.
- **`rows.ts` holds the rules** as plain functions with Node tests, and the page draws them. `rowsOf` answers the groups, how many
  are left out and the name that can be added; `toggled` the next value.
- **The page takes** `region` (its first ascensionists, with `name`, `userFk` and `username`), `me` (`id` and `username`),
  `answer` (`ReadAnswer` of the shared package: whether the region's list is complete), `value`, `onChange`, `search` and
  `onSearch`.
- **`onSearch` brings the search field, and stories on iOS leave it out**: there the field is in the title bar, which needs a
  stack, and Storybook has none. They pass a fixed `search`. On Android the field is the first part of the page and scrolls with
  it, inside `FormBody`, whose room for the keyboard counts only what is in it.
- **Order without a search**: a group of those chosen when the page opened or the search last changed, then the reader, then the
  others by name (`nameCollator`), then the added names. With a search: one group of all that match, in the same order, and the
  name to add last. So a tap never moves a row, and an added name stays where it was offered. The search text stays after a tap, so
  the checkmark shows where the finger is.
- **At most 30 of the others**, and everyone chosen now or when the search last changed, with the filter's line for how many are left out.
- **The reader is "Me" with the username below**, found by account and not by name. Chosen from the page they take the name of
  the region's row that is linked to them, if there is one. While that list is incomplete it is the name they had when the page
  opened. Another name for the same person makes the device take the link off without putting it back until the upload
  (`applyClimbers` reads the links before it deletes).
- **Two people are the same one** with the same name, case ignored, or when both are the reader's account: the save makes one row of them
  (`climberKey`), and names are not unique in a region. The list shows such people once, the reader before others, so nobody can
  be chosen twice and no two rows share a key.
- **Adding a name**: at least 2 characters, trimmed, nobody in the whole region has it (not only the 30 shown), it is neither the
  reader's username nor the word "Me", and `answer` is not `arriving`. The row reads "Add “…”" with a plus where the checkmark comes. After the tap it is that person's
  row, with the same key, so that a screen reader keeps its place.
- **"New" stands below a name once it is chosen**, if `answer` is `answered`. Never below the reader. The name to add has no second
  line: the web's "New climber, no account needed" only repeats the line above the list (the maintainer's wish).
  `routes_form_faNewBadge` gets its capital in the catalogue: the web draws it in capitals.
- **`onChange` takes a function of the latest choice**, as the tags page's: a second tap can come before the first is drawn.
- **The second line is muted** (`RowNote`), the maintainer's wish. On iOS Expo UI's own gray does not arrive.
- **While the list arrives** it ends with "Loading…" (`common_syncing`). A search without a match shows `SearchNotice` once
  nothing more can come and no name can be added. It is a React Native view: on iOS in a clear section with `RNHostView`, on
  Android outside `Host`.
- **`ClimberSearch` and `PillField` move to `ui/search/`**, the first as `NameSearch`: `forms/` imports nothing from `map/`. The
  type of the field's ref moves with them. On Android the page takes `PillField` itself, as `FormBody` already has the margin. For a
  name they start words with a capital; the map's own search does not.
- **The bar comes with #1734**, as for the tags: `FormScreen` around the page, the choice kept to it until Done, `useLeaveGuard`
  before it is dropped. Its title is "First ascent" (`routes_form_faLabel`): "First ascensionists" does not fit Android's bar.

## Compared with the web

| Web                                            | Here                                                                  |
| ---------------------------------------------- | --------------------------------------------------------------------- |
| Chips in the form                              | On purpose: a row and a page, as the issue asks                       |
| 5 suggestions                                  | On purpose: 30, on a page of their own                                |
| Those chosen leave the suggestions             | On purpose: they stay, with a checkmark                               |
| The text is cleared after choosing             | On purpose: it stays                                                  |
| Avatars                                        | On purpose left out                                                   |
| Enter adds what was typed                      | On purpose left out: there it keeps the browser from sending the form |
| A name can be added when the list failed       | On purpose also when offline (`unanswered`), without calling it new   |
| "“Me” logs it under your profile. New names …" | The same line above the list, passed by the form as its `subtitle`    |

## State changes the reader sees

| Change                                          | How it moves                                                                                   |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| A press on a row                                | The system's own highlight or ripple                                                           |
| Someone is chosen or taken off                  | Android: the checkbox's own motion. iOS: the checkmark is there at once, as in the system      |
| "Add" becomes that person's row                 | At once, in place: the plus gives way to the checkmark, and only the words change              |
| The list follows the search                     | At once with each letter, as on the map filter's page: motion would lag behind the typing      |
| Those chosen move to the top                    | At once, together with the search text that changed                                            |
| "Loading…" gives way to rows                    | At once, in their place by name: a row may move, as when the list on the filter's page arrives |
| The page comes and goes, the row's names change | The stack's push, which covers the row                                                         |
| "Reduce motion" is on                           | Nothing else moves, and the checkbox and the push follow the system                            |

## Risks / Trade-offs

- [The tags field changes in its review] Only `selectable` and the shape are used, and this branch is rebased onto it.
- [The search in a form's bar on iOS shows in no story] Tried on a temporary route with `FormScreen`, which is not committed.
