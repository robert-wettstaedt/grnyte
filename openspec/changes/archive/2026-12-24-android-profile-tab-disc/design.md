# Design

## Context

See proposal.md for the motivation. `ProfileIcon` is drawn by the Android tab bar only (`_layout.android.tsx`), inside
`TabItem`, which hands it the tab's colour: `onSelected` when the tab is selected, `muted` when not. iOS uses an image
for each first character (`avatars.ts`) in two fixed violets, because a native tab icon is an image and its glass bar
does not follow the scheme.

## Goals / Non-Goals

**Goals:**

- The same shape as iOS: a filled, muted disc with the letter.
- No new colour, asset or helper.

**Non-Goals:**

- Pixel identity with iOS. Android's bar has a Material palette generated from the violet (`useTheme.android.ts`)
  and a selected indicator of its own (`TabItem`).

## Decisions

1. **The disc takes the tab's colour, not the iOS image.** The iOS image has two fixed violets that are not roles
   of the Android palette, and it would be the only icon in the bar that does not change with the selected state. Alternative considered:
   show the iOS image as it is, which is identical to iOS but the only icon in the bar that ignores its state.
2. **The disc is its own view at 22% opacity under the letter**, the opacity of the iOS disc. A colour role is a hex
   that may already carry alpha digits (Android's always do), so the opacity is set on the view and never appended
   to the colour string.
3. **The letter is the first character of `initials(name)`.** A username has no white space (`usernameSchema`), so it is one character,
   as on iOS. The letter grows from 11 to 13 px, since it no longer shares the 24 px with a ring.

4. **No data changes.** The name is the existing local read in `useOwnName`, a synced row. There are no writes.

## Guidelines read

| Page                                                                                                    | Follows                                                                                                                                                                                                                                       | Differs                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Material 3, Navigation bar, guidelines](https://m3.material.io/components/navigation-bar/guidelines)   | one icon and one label for each destination; the active indicator only on the active one; the letter has the icon colour of its state, which has the 3:1 contrast with the container; on the disc it has less, to be looked at in the stories | "icons that symbolize the content of their page": a letter is the person, not a symbol (as on iOS, and the person icon stays until the name has synced). "A filled icon for the active destination and outlined icons for inactive": the disc is filled in both states, as on iOS; the state shows in the colour, the indicator and the label's weight. The disc at 22% is a second, low-contrast tone inside the icon |
| [Material 3, Navigation bar, specs](https://m3.material.io/components/navigation-bar/specs)             | the roles: on-secondary-container on secondary-container when active, on-surface-variant when not                                                                                                                                             | none from this change (the floating pill is the Android tab bar's own deviation)                                                                                                                                                                                                                                                                                                                                       |
| [Material 3, Navigation rail, guidelines](https://m3.material.io/components/navigation-rail/guidelines) | the same icon rules as the bar; the indicator behind the icon                                                                                                                                                                                 | the same two as in the bar                                                                                                                                                                                                                                                                                                                                                                                             |
| [Material 3, Navigation bar, overview](https://m3.material.io/components/navigation-bar/overview)       | three destinations that do not change                                                                                                                                                                                                         | none from this change. The May 2025 update made the active label `secondary`; the bar's labels are not touched here                                                                                                                                                                                                                                                                                                    |
| [Material 3, Navigation rail, overview](https://m3.material.io/components/navigation-rail/overview)     | the pill-shaped indicator shows the active destination, not the icon's fill                                                                                                                                                                   | none from this change                                                                                                                                                                                                                                                                                                                                                                                                  |
| [Material 3, Navigation rail, specs](https://m3.material.io/components/navigation-rail/specs)           | the same icon roles as the bar                                                                                                                                                                                                                | none from this change                                                                                                                                                                                                                                                                                                                                                                                                  |
| [Apple, Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)               | "Prefer filled symbols or icons": the disc is the filled form                                                                                                                                                                                 | not an iOS change; the iOS tab is the model and is not touched                                                                                                                                                                                                                                                                                                                                                         |

## Risks / Trade-offs

- A disc at 22% of `onSelected` on the `selected` indicator has little contrast with it. The letter carries the
  meaning and keeps the full colour; check it on the phone in both schemes.
- There is no component runner in the native app, so the look is checked in the stories and on the phone.
