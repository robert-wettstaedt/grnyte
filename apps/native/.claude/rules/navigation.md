---
paths:
  - 'src/app/**'
  - 'src/shell/**'
  - 'src/siblings/**'
  - 'src/accessory/**'
  - 'src/button/**'
  - 'src/pages/**'
  - 'src/start/*.ts'
  - 'src/start/*.tsx'
---

# Routes, tabs and bars

- The root, the tabs and each tab's stack name an `anchor` in `unstable_settings`, or a page opened by a link from a
  closed app has no way back; `src/start/links.test.ts` holds the pages such a start puts in the stack.
- A new page with a link of its own goes into `src/app/+native-intent.ts` too.
- Every scrolling page in a tab pads its content by `useBarInset()`, which is 0 on iOS, where the system insets the
  first scroll view of a tab.
- A new `Stack` whose pages go back takes `backBar` in its `screenOptions`, or `headerBackButtonDisplayMode:
'minimal'` if each of them has a `FormBar`, which brings Android's button. iOS back buttons show the symbol alone,
  as Apple's guidelines say.
- The round ground behind Android's close and back buttons is a decision and stays, though Material allows one filled
  button per bar (`interface/native-headers`).
- A screen passes the sibling bar `toSheetNav` over `summaryOf` its siblings. A page in the tabs gives it to the tab bar
  with `useHold`: on Android always, where it takes the tab bar's place, and on iOS unless `useFloats()` says that the
  window is wide, with the tabs at the top (`RouteBar`).
- A page over a form brings its own layers and credits routes (`LayersPage`, `CreditsPage`, `useMapSheet`): Explore's
  take the open place's sheet away.
