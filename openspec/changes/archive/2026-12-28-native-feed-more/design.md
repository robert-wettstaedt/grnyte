# Design

## How it is today

`eventCard` (`packages/shared/src/entities/feed/event/card/card.ts`) turns a group of events into what a card shows. It calls `cardView`, which cuts
the rows after `MAX_ROWS = 4` and gives `overflowCount`. `claim()` then gives each row the bar of the oldest event about it. The bars of all
other events that have a reaction land in `view.bars`.

In the app, `useFeed` calls `eventCard`, and `AscentEntry` draws `ClimbGroup`: a `Climb` per row and, with an `overflowCount`, a line of text that is no
button. A "claim" in this plan is what `CONTEXT.md` calls an accolade, or a community favorite: the strip on top of the box (`ClaimStrip`). Since #1578 a session draws no `view.bars`, as below the box they looked like reactions to the whole session.

## Decisions

1. **The app asks for all rows and cuts them itself.** `cardView` and `eventCard` get a last parameter `maxRows = MAX_ROWS`; `MAX_ROWS` is exported. The app builds its cards in one
   place, `viewOf(group, readerId)` in `feed/card/view.ts`: `eventCard` with the density `mixed` and `Infinity`. `useFeed` and the stories' `cardOf` call it, so its test covers both. `overflowCount`
   is then 0 in the app, and each climb gets its own bar in `eventCard`. The web passes no `maxRows` and gets the same rows and count as today. Not chosen: a second list `rest` in the view, which every web card would carry unused.
2. **Where the cut is.** `ClimbGroup` orders the rows first (`climbOrder`: the claim's climb leads) and then takes `MAX_ROWS` of them, so the claim's climb is
   never behind the line. The state is a `useState` in `ClimbGroup`, like the open state of a `Climb`: it ends when the list lets go of the entry.
3. **The line is `feed/rows/MoreRow.tsx`** on `ToggleRow` (`ascents/row/opening/`), the shell the climbs use: press, ripple, corners and what a screen reader needs. It holds the text and
   `Arrow`. Closed it says `leftOut(rest)`, open "Show less". It stays the last row of the box in both states. The text and the indent are props, so that it knows nothing of climbs and #1579 can use it.
4. **It can close again**, as an opened climb can.
5. **`leftOut` takes the rows it counts** instead of a number, all files and the shown rows: the hidden rows are now known, and so are their photos.
   `isSingle(rows)` is `rows.length <= 1`.
6. **A bar without a row of its own names one.** `EventReactionBar` gets `row?: string`, the `eventEntityKey` of the row its event is about, by the same two
   stages as `claim()`: its object, else its parent. `eventCard` sets it on `view.bars` only. `ClimbGroup` gives each `Climb` the bars that name its row, and the
   climb draws them below its own, without a button to add. The entry about one climb keeps `barsOf`. The web reads no `row`.
7. **The hint of `ToggleRow`** is left out when it would repeat the label: "Show less, button, Show less".

## Guidelines

- Apple's guidance on disclosure controls: a control that shows and hides more of the same content, near it, with a label that says what it does.
- Material's lists expand in place with an arrow that turns.
- Expo UI has `DisclosureGroup` (SwiftUI only) and `Collapsible` (both platforms). Both draw their own heading above the content and hold the content themselves, while the climbs are React Native rows with links, photos
  and reactions. So the line is built from the app's own `ToggleRow`, as the climbs are.

## Motion

Every change one can see. The spring takes 0.4 s without a bounce, from `useLayoutMotion`.

| Change                                                          | How                                                                                                                  |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| The line is pressed                                             | iOS: the ground shades while pressed. Android: ripple. From `ToggleRow`                                              |
| Opens: the box grows, the line and the entries below move down  | spring                                                                                                               |
| Opens: the other climbs appear                                  | they stand in a frame that clips them. It grows on the spring and uncovers them as the line moves down               |
| The line's text changes to "Show less" and back                 | no direction, so it fades in place: old out in 0.15 s, new in in 0.2 s (`SWAP`)                                      |
| The arrow                                                       | turns by half on the spring (`Arrow`)                                                                                |
| Closes: the other climbs leave                                  | the frame shrinks on the spring and covers them. They stay until it is closed (`hold`)                               |
| Closes: the box shrinks, the line and the entries below move up | spring                                                                                                               |
| Another tap while it moves                                      | the frame, the line and the arrow turn around from where they are; only the line's text fades anew                   |
| An entry is drawn, or drawn again after scrolling               | nothing moves                                                                                                        |
| A sync adds a climb                                             | it stands at once, and the others move on the spring, as before this change                                          |
| Reduced motion                                                  | nothing travels: the box and the arrow are at once at their end; the line's text still fades (`SWAP`), as #1675 asks |

The climbs do not fade, although that was the first plan: each has its own ground, so the gray box tore open while they faded (seen in the first recording). `useLayoutMotion` gets
`hold` for this: a leaving view that stays as it is for 0.6 s, which is longer than the spring.

## Risks

- **Closing a long session** pulls the page up under the reader, and the line goes up with it. The systems' own groups do the same, and nothing scrolls by itself. The recording of
  twelve climbs shows how far. If one loses the place, that becomes its own issue, as a climb with a long note does the same today.
- **An open entry closes when the list lets go of it**, about ten screens away, and then takes less room. Accepted for a single climb in #1578; here it is up to several rows. Checked once in the app: scroll far away and back.
- **Drawing eight climbs at once** on the Android phone can hold back the first frames. Looked at in the recording.
- **Every kind of card gets all its rows**, also a large burst of edits, although only sessions draw them. The rows are built from data that is already read; no query is added.
- **#1579 draws its rows from the same cards**: it takes over the cut and the line when it is rebased onto this, or it would show every place.
