# Native loading placeholders

## Why

Every guidebook screen of the app loads from the local database, and a section that jumps when its rows land
moves what the reader was about to tap. The screens need placeholders that take the size of what replaces
them, before the first of those screens is built.

## What changes

`apps/native/src/loading/` gets the building blocks every later screen uses:

- A pulsing box that stays unseen for its first 250 ms while already taking its space, stops pulsing under
  reduced motion and is hidden from screen readers.
- A text line that shows the real text when the caller has it, and otherwise a bar in a line box laid out by
  the same text style, so both are the same height at every text size.
- Rows for a list: as many as the known count, up to one screen, three when the count is unknown.
- An image that reserves its box from the stored width and height (4:3 when either is missing) and fades in.
- A section of a fixed height takes the box above with that height.
- A screen wrapper that announces "Loading…" once to VoiceOver and TalkBack, when the first placeholder under
  it becomes visible.

The fill colour sits in one module, for the theme (#1265) to replace.

The plan is `add-native-app`, design decision 28, reviewed there. This change adds no requirement of its own,
so it carries no spec.

## Out of scope

The PWA's skeletons (#1339). A key of its own for the announcement (#1337): until then it reads
`common_syncing`. `expo-image` and its cache (the media issues): the image uses React Native's own `Image`
behind one component. The screens that use the placeholders.
