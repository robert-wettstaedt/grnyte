# Delete an ascent from its row

## Why

An ascent row of the native app has a Delete button for the climber and for region admins, and it says "Not built yet". The code that
deletes on the device exists since #1799. This change connects both (#1801).

## What Changes

- **Delete asks first**, in the platform's own dialog, because the ascent's photos and videos go for good and there is no Undo. The
  question names the route, and the climber when the ascent is somebody else's. The title, the message and the toast
  are the web app's texts. The button says "Delete" in place of the web's "Delete ascent", as `interface/confirmations` shows it on an iPhone. A region admin gets this
  question for a member's ascent too, without the web's choice between tidying up and breaking the rules.
- **The row goes at once**, offline too, and a toast says "Ascent deleted". The list closes the gap with the motion it has.
- **An open photo viewer closes** when the last of its photos and videos is gone, for example because somebody deleted the ascent on another
  device. Today it stays open and black. While others are
  left it shows the next one, or the one before when the last page went, as today.
- **An open edit form stays** when the ascent is deleted elsewhere, and its save is refused with the reason. `useFormRow` and `saveAscent`
  do both already, so nothing is built for it here. The page itself is #1800.

It works wherever the row shows today: a route's list of ascents and the route page.

## Checked before building by hand

| Page or library                                                                     | What it says, and where this differs                                                                                                                                                                                                                           |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [HIG, Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts) | An alert for an uncommon destructive step that cannot be undone, a verb on the button, always a Cancel. The destructive style is for a step people did not choose on purpose; ours is red all the same, as `interface/confirmations` decided for every delete. |
| [Material 3, Dialogs](https://m3.material.io/components/dialogs/guidelines)         | A basic dialog with a brief headline, supporting text and two text buttons, the confirming one at the edge. No difference.                                                                                                                                     |
| [Material 3, Snackbar](https://m3.material.io/components/snackbar/guidelines)       | A short update on what was done, no icon, closes by itself. No difference.                                                                                                                                                                                     |
| `confirm` (`Alert`, Compose `AlertDialog`), `toaster`                               | In use already, and used here as they are.                                                                                                                                                                                                                     |

A swipe on the row and a long press were not considered: the button is on the row already.

## What moves

| Change                                                              | Motion                                                                                                                                                                                                                        |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The question opens and closes                                       | The system's own.                                                                                                                                                                                                             |
| The row goes                                                        | Between others it closes up with the list's spring, as fast as the rows below it move up, so that the card never shows a gap. The last row of a section fades out where it is (150 ms). With reduced motion both are at once. |
| The section's heading goes with its last row                        | As the row.                                                                                                                                                                                                                   |
| The row above or below gets the group's round corners               | At once, as when a filter changes the list. The leaving row covers it.                                                                                                                                                        |
| The last row goes and the notice takes its place                    | The row fades out, and the notice stands there at once, as when a filter leaves none.                                                                                                                                         |
| The number of ascents and the filter's numbers                      | At once, as with each sync today.                                                                                                                                                                                             |
| The grade votes                                                     | As today: the number of votes rolls, the bars change at once.                                                                                                                                                                 |
| On the route page, the next ascent moves up into the three it shows | It fades in once the row before it has moved past, and the rest makes room with the spring.                                                                                                                                   |
| The toast comes and goes                                            | Its own: it slides on iOS, Material's fade on Android.                                                                                                                                                                        |
| The viewer closes                                                   | The system's own way out, as with its close button.                                                                                                                                                                           |
| A refused delete brings the row back                                | It fades in, and the rows below make room with the same spring.                                                                                                                                                               |

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `guidebook/route-ascents`: Delete works in place of saying that it is not built yet.
- `media/viewer`: what the native viewer does when its files go.
- `moderation/removal-decisions`: the native app only tidies up, until it has the removal form.

A scenario of the open change `add-native-app` (`interface/native-look`) offers an Undo after deleting an ascent. There is none, so it is corrected
there to a block.

## Non-goals

- An Undo.
- Removing somebody's ascent for breaking the rules, with its form and reason (#1318). Until then an admin's delete in the native app is always tidying up: the climber
  gets the existing notice, and no decision is recorded.
- Deleting single photos or videos.
- The edit page (#1800), the logbook row on the profile page (#1810).
- Holding back an ascent that was logged and deleted offline. Once the queue has tried to send the first, it sends both, against the scenario "Written and deleted offline" of `sync/offline-writes`, in both apps: #1814. The ascent ends deleted either way.

## Impact

`apps/native/src/ascents/`, the route page's ascents and the media route. Tables read: `ascents`, `files`. The write is the existing mutator `ascents.delete`. No
message, table, URL or remote function is new or changed, so nothing is client-breaking.
