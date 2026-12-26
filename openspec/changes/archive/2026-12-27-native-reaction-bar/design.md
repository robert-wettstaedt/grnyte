# Design

## Context

`eventCard` (`packages/shared/src/entities/feed/event/card/card.ts`) already gives each row its `bar`, an `EventReactionBar`: the `chips`, the `eventId`, and
`readonly` for the reader's own event. `view.bars` holds the bars no row speaks for, such as the fifth ascent of a session that somebody reacted to. A chip
(`packages/shared/src/entities/feed/reaction/chips.ts`) has `emoji`, `count`, `mine` and the `names` of everyone who reacted, oldest first. `QUICK_REACTIONS` there is the
fixed order of the five, and `withOwnEmoji` gives the chips after the reader chose one or none.

`AscentEntry` (#1575, `apps/native/src/feed/ascent/`) draws the climbs of an entry in `ClimbGroup`, one `Climb` per row. A `Climb` is an `OpeningRow`
(`apps/native/src/ascents/row/opening/`), which decides itself whether a tap shows more. `EmojiSheet` and `UserRow` came with this issue's earlier parts.

## Goals and non-goals

One component for every kind of entry, checked in Storybook inside the ascent entry. Not its saving, and not the page.

## Decisions

1. **The bar.** `feed/reaction/ReactionBar.tsx` takes `bar: EventReactionBar`, `onReact(emoji: string | undefined)`, and `adds`, whether it shows the button. It draws
   a wrapping row of `ReactionChip`s and, with `adds` and unless `readonly`, the button (`smilePlus`, `reactions_add`). `onReact` gets the emoji the
   reader holds afterwards, or nothing: `chosen(chips, tapped)` in `feed/reaction/rules.ts` decides that. A state and not a
   toggle, as on the web, so that a repeated send lands where it showed. A bar with neither chips nor button draws nothing. Comments and `regionFk` are ignored. Nothing here is a synced read or a mutator.

2. **A chip.** React Native draws it: 32 high, at least 44 wide on iOS and 48 on Android, emoji 16 and count 15. iOS: a capsule on `fill`; the reader's own has a ring of 1.5 in `tint`, the `TINT_WASH` and
   `onTintWash` text. Android: Material's chip, corners of 8 with a line of 1 in `border`; the reader's own is filled with `selected` and has `onSelected` text, without the line. Read-only chips have no
   ground. `hitSlop` brings the touch area to 44 on iOS and 48 on Android; the rows of a wrapped bar are 12 apart on iOS and 16 on Android,
   so that the touch areas do not overlap.

   Alternative: `FilterChip` and a SwiftUI button from Expo UI. Rejected: every chip would be a native host of its own inside a list that scrolls, SwiftUI has no chip, and
   Material's takes `onClick` only.

3. **The bubble.** `ui/bubble/Bubble.tsx` and `Bubble.android.tsx`, with `open`, `onClose` and `children`. It is rendered inside its anchor and fills it without taking touches. The anchor is a view in the bar that lies where the button is: it follows the button while the bubble is open and stays while it closes. Inside the button the bubble moved along as the new chip pushed the button aside, and jumped to the left on Android. The parent owns `open`: a
   choice sets it to false, and `onClose` asks for the same after a tap outside or back. The parent renders the bubble from the first opening on and leaves it there, because neither system reports the end of the
   closing motion, and removing the host earlier would cut it. So only a chip or button that was used has a native host. The button stays in the bar,
   even when `adds` turns false, after its own bubble or sheet took the only reaction back: they close in peace, and the reader can choose again. When somebody else's only reaction goes at that moment, the button goes with them. Accepted: it is
   rare, and a tap opens the climb and the button again.
   - iOS: `Popover` from `@expo/ui/swift-ui`, which stays a popover on a phone (`presentationCompactAdaptation`). Its trigger is a clear view that fills the host. `PopoverView` reads `isPresented` as it appears too, so a
     bubble rendered open opens. `onIsPresentedChange(false)` calls `onClose`; it stays silent after a close by the prop.
     SwiftUI passes the tap that closes it on to what lies under it, where it gave or took back a reaction, and has no switch for that. So the app's outer view takes every touch while a bubble is open
     and for 400 ms after, while it fades, or the second of two quick taps on an emoji hits the chip below (`ui/bubble/outsideTap.ts`). Such a touch also closes the bubble.
     It stands above the button (`arrowEdge` names the bubble's edge with the arrow), or below it with less than 90 of room under the top safe area. Measured on each opening: iOS keeps to a given side even where it cuts the bubble off, and without one it
     chooses the side of a button at the screen's edge.
   - Android: `DropdownMenuPopup` in a `Box`, as in `apps/native/src/actions/tile/MoreMenu.android.tsx`, with that file's `verticalScroll()` and `clippingEnabled: false` (clipped, it comes loose near the bottom
     edge), `anchorPosition="above"` and one `DropdownMenuGroup`. It opens below when there is no room above.

4. **Choosing.** `feed/reaction/EmojiChoice.tsx` and `.android.tsx`: the five side by side in a bubble, each 44 on iOS and 48 on Android, the reader's own on a round ground. A tap reports
   and sets `open` to false. After the five a plus (`reactions_all`) closes the bubble and opens `EmojiSheet`, as on the web. A reader whose emoji is not one of the five sees none marked in the bubble, but in the sheet.

5. **Who reacted.** `feed/reaction/Reactors.tsx`: a `Sheet` with `reactions_people` as its title and one `UserRow` per person with their emoji at the end, whichever chip was held (the owner's choice), as high as its content for up to three people, which is what a phone on its side has room for unless the text is large, else tall and
   scrolling. The bar holds one for all its chips, so that it closes with its motion when the last reaction goes. Which of the two kinds it is stays as it was on opening. A chip knows names and no ids, so the rows lead nowhere. On a read-only chip a tap does the same as holding: it has
   nothing else to do, and the chip takes the touch from the climb around it either way.

6. **Where bars stand.** `Climb` puts the bar below everything else in its text column. `showsAdd(row, { expanded, single })` in `feed/ascent/rules.ts`: never on a read-only bar or a row without one, else if the climb
   is the only one of its entry, if somebody reacted, or if the climb is open. `OpeningRow` gets `end`, which stands below everything else open or closed, and `more`, which says that `end` holds more once the row is open: so a
   climb without a note can be opened to react, and says so with its arrow. The reader's own bare climb stays closed. `ClimbRow` in `entity.ts` gains the `bar`. `AscentEntry` puts `view.bars` below the group, at the right edge, each with the button if it has chips. One that only has comments
   draws nothing. A card without rows, which `eventCard` makes for an entity's own page, does not occur here; that page decides about its bar. As on the web, these bars do not name their climb. `onReact(eventId, emoji)` joins `ClimbReader`.

7. **Screen readers.** A chip is a button, "🔥, 4", selected if it is the reader's own. The names are an accessibility action on it, labelled with
   `reactions_people`, because holding is hard to find. `ToggleRow` keeps its content reachable, so the bar needs nothing from it. In the bubble each emoji can be activated and the reader's own is selected. On iOS it is a button; Expo UI has no such role for Compose, so TalkBack says only how to activate it.

8. **Vibration.** `switchedOn` from `feedback/haptics.ts` as an emoji is given. Taking one back stays still.

### Checked before building by hand

| Part         | System or library option                                                                       | Decision                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Chip         | `FilterChip` (Compose), SwiftUI `Button`                                                       | By hand, see decision 2                                                                                                           |
| Five emoji   | SwiftUI `Menu` with a `ControlGroup` palette, `DropdownMenuItem`s, `HorizontalFloatingToolbar` | A palette draws symbols, not text. Items stack as a list of five. A toolbar has no anchor. The popup and popover are the system's |
| Who reacted  | `TooltipBox` with `RichTooltip` (Compose), `ContextMenu` (SwiftUI), a bubble                   | The owner chose a sheet: a list of people can be long                                                                             |
| Wrapping row | `FlowRow` (Compose)                                                                            | `flexWrap`                                                                                                                        |

### What the person can see change

| Change                                 | How it moves                                                                                                                                                             |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A chip or the button is pressed        | iOS: opacity 0.6 while the finger is down. Android: ripple                                                                                                               |
| A chip becomes the reader's own or not | Ground and line blend in 150 ms. The text takes its color at once                                                                                                        |
| A count changes                        | At once. The chip's width and its neighbours move with the layout spring                                                                                                 |
| A chip appears or goes                 | It leaves in 80 ms and comes after 120 ms, so that the button does not slide across it. The others and the button move with the layout spring                            |
| The bar takes or loses a row           | The climb, the rows below and the entry's end move with the layout spring they already have                                                                              |
| The button appears as a climb opens    | Fades in 150 ms after 120 ms, as a chip does                                                                                                                             |
| A bubble opens or closes               | The system's own motion, out of its anchor. The mark of the own emoji stays as it was while the bubble closes. It closes where it opened, also when the button has moved |
| A sheet opens or closes                | The system's own motion from the bottom. After the plus the bubble closes as the sheet comes                                                                             |

With reduced motion everything is there at once (`useLayoutMotion`, `useReducedMotion`); the bubbles follow the system.

### Guideline pages opened

| Page                                                                                      | What it says                                                                                                                                            | Here                                                                                                                                            |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| [Apple, Popovers](https://developer.apple.com/design/human-interface-guidelines/popovers) | Little content, the arrow at what opened it, closes with a choice or a tap outside, one at a time. Avoid it in compact views and use a sheet there      | Differs on the iPhone, where it stays a popover: it keeps the climb in sight, as the reactions in Messages do. The owner chose it               |
| [Apple, Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)   | At least 44 by 44, a press state for a custom button                                                                                                    | Follows                                                                                                                                         |
| [Apple, Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures) | A shortcut gesture supplements, it does not replace                                                                                                     | Differs: on a chip that can be tapped, holding is the only way to the names, as on the web's touch screens. Screen readers get an action for it |
| [Material, Chips](https://m3.material.io/components/chips/guidelines)                     | Outlined on the page, 8 apart, targets of 48, wrap to the next line; selected ones are filled                                                           | Follows the look. Differs: a filter chip filters, and these react                                                                               |
| [Material, Menus](https://m3.material.io/components/menus/guidelines)                     | Opens at its anchor and moves where there is room; simple content in slots, targets of 48, single choice; on small screens a sheet is worth considering | Follows, but the items stand side by side                                                                                                       |

### Differences from the web

| Web                                             | App                                                          |                                                                                                         |
| ----------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| Bars end at the right                           | The same                                                     | The owner's choice: a button for comments joins the one to react                                        |
| Every row has the add button                    | In a session only after a reaction or when the climb is open | On purpose: in a session of five climbs, five empty buttons outweigh the climbs                         |
| The full picker behind a `+` in a popup         | In a sheet                                                   | On purpose: as every list of that length in the app                                                     |
| Read-only chips look like the others            | They have no ground                                          | On purpose: a tap there gives nothing                                                                   |
| The five do not mark the reader's own           | The own one is marked                                        | On purpose: a tap on it takes it back                                                                   |
| The names in a popup or a sheet, by the pointer | Always a sheet                                               | On purpose: a phone has no pointer                                                                      |
| A person who has not synced is an empty line    | "Someone"                                                    | On purpose: a sentence waits for its name, but in a list one missing name must not hold back the others |
| The comment button in the bar                   | Missing                                                      | Out of scope of #1316                                                                                   |

## Risks

- The bubble and the sheet after the plus change places. UIKit may drop a sheet that is asked for while a popover still closes. A recording on iOS shows it.
- `Popover` or `DropdownMenuPopup` may not anchor to a host that fills a React Native view. Task 1 tries that on both systems before anything is built on it. If it fails, the bubble is drawn in a
  React Native `Modal` at the anchor's measured place, and the owner hears of it first.
- A hold must not also count as a tap, on the chip or on the climb around it. React Native fires no `onPress` after an `onLongPress`; a recording shows it.
