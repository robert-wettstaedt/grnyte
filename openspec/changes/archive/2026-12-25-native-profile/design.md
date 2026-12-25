# Design

## Context

See `proposal.md`. The web counterpart is `ProfileHeader.svelte`. `useNumbers()` of `native-profile-numbers` answers
each number as a value, `arriving` or `unavailable`; that change's design says when each holds.

## What exists and is used

| Need                                | Used                                                                                                                     |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| The numbers                         | `useNumbers()` (`native-profile-numbers`)                                                                                |
| The username                        | `useOwnName()` (`src/shell/ownName.ts`)                                                                                  |
| The avatar                          | `Avatar` of the ascent row (#1334), with a `size` added                                                                  |
| The grade as text                   | `useGradeOf()` in `src/settings/`, new: `gradeLabel`, `useGrades()` and the scale. The map's search uses it too          |
| The grade scale                     | The query in `SearchList.tsx` and `useFilterOptions.ts`, moved into one hook in `src/settings/`                          |
| The short count                     | `formatCompactCount` of the shared library                                                                               |
| Placeholders                        | `LoadingScreen` and `LoadingText`, the latter only while the text is missing: it cuts text to one line and does not fade |
| The fade                            | `useLayoutMotion()`, which leaves the motion out when the system asks for less                                           |
| Window size, room above the tab bar | `useWindowSize()`, `useBarInset()`                                                                                       |
| The title and the settings button   | The settings page's change (#1271)                                                                                       |

Checked before building by hand: neither SwiftUI, Material nor Expo UI has a component for a person's header or for a
row of figures. Both systems' grouped rows (`LabeledContent`, Material's list item) were built and compared: they fit the
settings, but above the grouped lists that follow (#1551) everything on the page looked alike. So each number stands on
a tile of its own, in React Native views and text, as decision "Content screens" of `add-native-app` has it.

## Decisions

1. **Layout.** Avatar 80, name, then three equal tiles, each with its number above its label, at most 640 wide. The page
   and the tiles have the grounds of a grouped page (`useGroupColors()` of the ascent row, #1334). In a window of compact
   height the avatar stands beside the rest. When a third of the width is too narrow for the longest label at the
   system's font scale, the tiles stand below each other. There is no layout of its own for tablets.
2. **`ArrivingText` draws the name and each number** (`src/profile/header/`, only for this page): a placeholder of one line's
   height while the text is on its way, then the text, which fades in, wraps and is never cut off. A new text is a new
   element, so it fades in the same way.
3. **A grade counts as arriving until the grades are read.** `gradeLabel` answers a dash without them, which would
   claim that the grade is not known.
4. **The debug screen becomes the page `/profile/debug`**, opened from a row at the end of the profile. The push card
   and the sign-out button go with it. The row's label is an English literal like the whole of that screen: both are
   temporary, and no build with them reaches people outside the team.

Reads: `users`, `grades` and `user_settings` are synced streams, beside those of `useNumbers()`. No writes, no schema
change.

## What a person sees change, and how it moves

| Change                                       | Motion                                                                          |
| -------------------------------------------- | ------------------------------------------------------------------------------- |
| A placeholder becomes a name or a number     | The text fades in over 150 ms on the same line, so nothing shifts               |
| A dash becomes a number, or a number changes | The same fade. No counting up: it delays the answer and says nothing            |
| The window turns or resizes                  | None of our own: the system animates the turn, and the layout is new underneath |
| The debug page opens and closes              | The stack's own push and pop                                                    |
| The debug row is pressed                     | The system's highlight or ripple                                                |

With reduced motion the fades are gone and the text is simply there.

## Screen readers

The name is a heading. Each number is one element with its label first ("Sends, 128"). A dash is read as not available.
The avatar is hidden, since the name follows it.

## Guideline pages read

| Page                                                                                      | Where the design differs                                                             |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| [HIG: Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)   | Nothing                                                                              |
| [HIG: Layout](https://developer.apple.com/design/human-interface-guidelines/layout)       | Centered, where Apple puts the most important things at the leading side: as the web |
| [Material 3: App bars](https://m3.material.io/components/app-bars/guidelines)             | Nothing                                                                              |
| [Material 3: Breakpoints](https://m3.material.io/foundations/layout/breakpoints/overview) | One column on wide windows, until the ascents (#1551) can fill a second              |
| [Material 3: Typography](https://m3.material.io/styles/typography/applying-type)          | Nothing                                                                              |

## Risks

- The ascent row (#1334) is not merged. Mitigation: if it is still open when the page is built, the page's branch is
  based on it.
- The look is a recommendation until it is confirmed: tiles, the avatar beside them in landscape, a dash for
  contributions offline. Mitigation: each is one small place to change.
