# Design

## Context

A reaction is one emoji, and the server takes any emoji of Unicode's list (`packages/shared/src/entities/feed/reaction/schema.ts`). The web shows them with
`emoji-picker-element`, a custom element for browsers, and reads its data from `emoji-picker-element-data`: name, tags, group and version of each emoji, in German and in
English.

## Decisions

1. **The sheet.** `ui/sheet/Sheet.tsx` with `open`, `onClose`, `title`, `tall` and `children`, on `BottomSheet` from `@expo/ui/community/bottom-sheet`: SwiftUI's sheet and Material's
   `ModalBottomSheet`, made to hold React Native lists. `tall` rests at half the screen and at all of it (in a low window, as a phone on its side, it opens at all of it), else the sheet is as high as its content. It closes by a swipe, a tap outside, back, and when the parent
   sets `open` to false; each calls `onClose`, unless `open` is true again by then. It opens and closes through the methods of Expo's sheet: set by its `index`, Android's went away in one frame. Asked for again while it closes, it finishes and then opens again. What it holds starts anew at each opening, so the search is empty again. On iOS a list runs on below the system's bar and pads its own end. Android's sheet ends it above the bar and the keyboard: it can only give up both, and results would lie behind the keyboard. On Android the content is at most 640 wide, as Material's sheet is, because Expo lays it out as wide as the window. It is rendered from the first opening on and stays, because taken away sooner it could not close with the system's motion. The
   header is the one of the sheets over the map: the title at the start and a close button at the end. A choice, a swipe and a tap outside close it too. A tap inside goes no further, or it would press the row that the sheet is rendered in. A view around the sheet takes it, not one inside: on iOS a list does not scroll while a view above it holds the touch. On its side an iPhone shows a sheet over the whole screen without a grabber, and
   there the button is the one sign of the way out.

   Alternative: a sheet of the router, as over the map. It is the app's first choice for a page of its own. Here the sheet belongs to one climb in a list and hands an emoji back to it; as a page it needs an address,
   and a way back for the choice.

2. **The emoji.** `loadEmoji(locale, newest)` in `emoji/search.ts` reads the web's data with `import()` as the sheet opens for the first time, so that the start of the app does not pay for it. It leaves out the parts of
   other emoji (group 2) and what the oldest system the app runs on cannot draw, which would show as an empty box: iOS 26 draws version 16, Android 13 draws version 14. `normalizeEmoji` gives each the form the server stores,
   so that the reader's own one is found again. A toned one from the web is not in the grid, so none is marked then, and a choice replaces it.

3. **The search.** An emoji matches when each word of the search is the start of one of its words, from its name and tags. As one types, from the first letter. An emoji pasted into the field finds itself, a toned one its plain form. No match shows `SearchNotice`.

4. **The grid.** `grid/EmojiGrid.tsx` with the list in `EmojiList.tsx`: a `FlatList` of rows, as many cells as fit with at least 44 on iOS and 48 on Android. Titles stand above the first row of a group, also in a search. The reader's own emoji stands on a round
   ground. Emoji keep their size when the text grows, titles and the field grow.

5. **The search field.** `SearchField.tsx` above the grid, which it does not scroll with: magnifier, `common_searchShort` as the hint, and a cross once there is text. It is uncontrolled, as every field of the app, and has no label above it: the title and the magnifier say what it is, as in the system's own search fields. With the focus the sheet rises to its full height, as Android's keyboard would cover half of one.

6. **The category bar.** `grid/GroupBar.tsx`, fixed below the list on iOS and above it on Android, as in each system's own emoji picker. Android's sheet at half the screen is a whole one pushed down, so a bar at its end would lie below the screen. It has one icon per group, spread over the width up to 480. A tap jumps to the group, and a round ground marks the group one looks at, also while
   scrolling. A search hides it, since its results are a short list from all groups. With the keyboard open, the one of iOS stands right above it. Each icon is a button with the group's name and its selected state. On a phone an icon
   has about 40 points of width, less than the usual 44 and 48, as in the emoji keyboards of both systems: nine do not fit otherwise.

   A jump draws a new list that starts at the group (`useGroup.ts`) and shows once it is drawn. Scrolling the old one there left it empty for some frames. The new one draws a window's worth of rows, because a `FlatList` that
   starts further down adds no more until it is scrolled, and the sheet can grow. A turned phone starts at the group one looks at.
   On a tall tablet the last group is lower than the list, so it gets room below it: it reaches the top and is marked as any other.

### Checked before building by hand

| Part         | System or library option                                                    | Decision                                                                                                                                                                                          |
| ------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Picker       | The emoji keyboard (iOS), `androidx.emoji2.emojipicker`                     | iOS opens that keyboard only from a native text field of one's own, and only for people who have it switched on. Android's needs a native module, has no search, and iOS would still need its own |
| Picker       | `rn-emoji-keyboard` and others on npm                                       | Hardly maintained, each with a sheet of its own look                                                                                                                                              |
| Sheet        | `BottomSheet` of Expo UI                                                    | Used                                                                                                                                                                                              |
| Search field | The router's header search, SwiftUI `searchable`, Compose `DockedSearchBar` | The first two need a page with a navigation bar. Expo's wrapper of the third cannot clear its text                                                                                                |
| Category bar | Segmented control (iOS), tab row and segmented buttons (Compose)            | Apple advises about five segments on a phone, and there are nine. Expo UI has no tab row, and segmented buttons are for up to five. Android's own emoji picker draws such a row by itself too     |
| Grid         | SwiftUI `LazyVGrid`, Compose `LazyVerticalGrid`                             | Expo UI has neither                                                                                                                                                                               |

### What the person can see change

| Change                       | How it moves                                                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| The sheet opens and closes   | The system's motion from the bottom, with reduced motion as the system does it                                                 |
| The sheet's height           | Follows the finger, and rises when the grid is scrolled up. The focus of the search raises it                                  |
| The emoji arrive             | At once, below the field that is there from the start. Reading takes less than the sheet's motion                              |
| The search changes the emoji | At once: they answer each letter, and a motion would lag behind the typing                                                     |
| The marked group             | The round ground slides to the icon in 0.4 s without a bounce, at once with reduced motion. The icon changes its color at once |
| A tap on a group             | The list is there at once, as in the emoji keyboards: scrolling past hundreds of emoji would take long and show nothing        |
| The bar goes and comes       | At once, with the first letter of a search and with its last one gone                                                          |
| An emoji is pressed          | Opacity 0.6 while the finger is down                                                                                           |
| The cross in the field       | At once, with the letter that brings it                                                                                        |

### Guideline pages opened

| Page                                                                                                | What it says                                                                                                                                            | Here                                   |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| [Apple, Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)               | A simple task before going back. Half height first where more can follow, a grabber, closing by a swipe, a close button at the top, one sheet at a time | Follows                                |
| [Apple, Search fields](https://developer.apple.com/design/human-interface-guidelines/search-fields) | Search icon, clear button, hint. Search while typing, results in categories. Inline when it searches the content beside it                              | Follows. The field is drawn by the app |
| [Material, Bottom sheets](https://m3.material.io/components/bottom-sheets/guidelines)               | Opens at no more than half the screen, scrolls inside, closes by a choice, the scrim or a swipe. A close button once it fills the screen                | Follows                                |
| [Material, Search](https://m3.material.io/components/search/guidelines)                             | A bar below the title for the content of one view, its color more than one step from the ground, a cross to clear                                       | Follows                                |

### Differences from the web

| Web                                                                                              | App                                                                | Why                                                                                    |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| Group names and the search hint are English                                                      | In the reader's language                                           | On purpose                                                                             |
| Skin tones                                                                                       | Missing                                                            | Out of scope: one more surface to choose on. A toned emoji from the web shows as it is |
| The search starts at two letters, takes every word but the last as a whole, and knows shortcodes | From the first letter, each word by its start, names and tags only | On purpose: simpler, and it finds more                                                 |
| Every emoji the browser can draw                                                                 | Up to the version named above                                      | On purpose: some new ones are missing on newer systems, but none is an empty box       |

## Risks

- The library's sheet is young. Its height, keyboard and closing are tried on both platforms before the pull request.
