# Design

## Measured

On an iPhone SE simulator, a sheet at full height with a scrolled list. Heights are from the top of the screen:

| Tap                                         | Button | List            |
| ------------------------------------------- | ------ | --------------- |
| 33 pt, 3 pt above the button                | none   | goes to the top |
| 37 to 64 pt, on the button                  | closes | goes to the top |
| 68 to 78 pt, on the button                  | closes | stays           |
| on the title at 60 pt                       | none   | goes to the top |
| on the button, moved by 10 pt while pressed | none   | stays           |

On an iPhone without a home button the zone ends above the button: at 84 pt a tap only closes, at 50 pt it only scrolls.

On an iPhone SE simulator with iOS 27.2, the changes sheet in a scroll view as in the feed, a long list, and a tap on the
middle of the button while the list rolls: 10 of 10 presses were lost. With the touch kept from the scroll view and nothing
else changed, 20 of 20 closed the sheet. The first measurements missed this: no list surrounded that sheet.

## Decisions

- **The view around the sheet stops `onTouchStart`.** A React Native `ScrollView` claims the press on a scroll event while it
  counts a touch as its own, and touches bubble through the React tree, also out of a sheet. The sheets over the map are
  pages of their own, and a form field's sheet has the system's buttons, so neither has this fault.
- **No larger touch area.** The first table shows that a tap just above the button misses it. That is a real miss.
- **Not `scrollsToTop={false}`** on the list: it would take away the system's tap on the status bar.
- **A press that moves by 10 pt stays the sheet's drag**, as for every control in a system sheet.
- No test: there is no component runner in `apps/native`, so the presses are counted on simulators.
