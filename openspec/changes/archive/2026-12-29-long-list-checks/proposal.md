# Two checks catch a long list that is built without FlashList

## Why

The native guide says that a list that can get long is a FlashList, which builds only the rows in reach. Nothing checks
it. The slow place sheet of #1786 was a `.map()` over the rows in `LinkCard`, and no lint rule can see how many rows a
list will have.

## What Changes

- `LinkCard` (`apps/native/src/ui/kind/LinkCard.tsx`), the card that draws all its rows at once, warns on the console of
  a development build when it holds more than 20 rows. The warning gives the number and points to FlashList.
- `eslint.config.js` refuses a new `FlatList` or `SectionList` in `apps/native`, by import (renamed ones too) and as
  `Animated.FlatList`. The message points to `src/map/place/list/`. Type imports stay allowed: they build no list.
- The lists that exist stay as they are, named as exceptions: `AscentList`, `FeedList`, `Reactors`, `EmojiList`,
  `MediaGrid` and `PageList`.
- The native `AGENTS.md` names both checks where it asks for FlashList.

## Scope

In scope: the two checks, a test for each, and the sentence in the guide.

## Non-goals

- Moving an existing list to FlashList.
- A new component with its own `.map()` over many rows. A rule against `.map()` would hit over a hundred harmless places
  (menus, chips, tabs), so the guide and the review have to catch that.
- A warning in a release build.

## Options checked

| Option                                          | Verdict                                                                                                                                  |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| ESLint's own `no-restricted-syntax`             | Taken: the native block already sets it, and one list of selectors covers imports and `Animated.FlatList`                                |
| ESLint's own `no-restricted-imports`            | No: it misses `Animated.FlatList`, refuses type imports, and the native app would need the shared import entries spread in a second time |
| A rule of our own, as `scripts/eslint/` has one | No: two selectors do it                                                                                                                  |
| React Native's own warning about slow lists     | No: `VirtualizedList` has one, a plain view with many children has none                                                                  |

## What moves

Nothing: no screen changes. A development build shows React Native's usual warning banner.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None: this checks how the code is written, not what the app does.

## Impact

No entity module, route, table, message, URL, remote function or manifest id changes. An open branch that adds a
`FlatList` or `SectionList` in the native app fails the lint once it is rebased.
