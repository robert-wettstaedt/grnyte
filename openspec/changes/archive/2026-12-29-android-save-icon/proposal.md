# Proposal

## Why

On Android a form's top bar holds the close button, the title and "Save" as a filled button with its word. The German
"Speichern" is long, so a title such as "Begehung eintragen" gets little room and is cut off on a narrow phone (#1831).

## What Changes

- On Android the action that keeps what was entered is a filled icon button with a checkmark, as it is on iOS already.
- The button is Material's small, wide icon button: 52 dp wide, 40 dp high, with a touch area of 48 dp. It keeps the
  colors of today's button, and the same size while it works.
- TalkBack still reads the action's word: "Save", "Log" or "Done".
- The rule that moves the title above the fields was measured again and keeps its numbers.
- The location picker's title was cut although it fits: Android measured it beside the system's back arrow, which the bar
  hides a moment later. The picker now hides the arrow from the start.

It concerns every form at once, because all of them take their bar from `FormBar`: area, block, route, ascent, the
location picker and the pages for text, tags and first ascensionists.

### Options checked

- Expo UI's `FilledIconButton` for Compose, which is Material's own filled icon button. Nothing is drawn by hand.
- Material's page about app bars allows one filled icon button, preferably a wide one. Its page about full-screen dialogs
  asks for the word "Save". The maintainer knows this slight deviation and chose the icon on 2026-12-29.
- `FormButton` holds the colors, the spinner and the label for TalkBack already, so it takes the icon instead of a second button beside it.

### State changes

| Change             | Motion                                                                                                          |
| ------------------ | --------------------------------------------------------------------------------------------------------------- |
| Pressed            | Material's ripple, which the button brings along.                                                               |
| Saving             | None: the spinner takes the checkmark's place in a button of the same size, as it takes the word's place today. |
| Refused            | None in the bar: the checkmark is back, and the field says what is wrong.                                       |
| Saved              | The form closes, as today.                                                                                      |
| Title below or not | None: it changes only with the window or the text size.                                                         |

## Non-goals

- iOS, which has the checkmark already.
- Actions that do not save. They keep their word.
- The texts of the titles and of the actions.
- The close button and the back arrow.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `interface/native-forms`: a new requirement for the action that saves on Android.

## Impact

- `apps/native/src/forms/`: `FormButton` with its story, `FormBar.android.tsx`, a comment in `FormScreen.tsx`.
- `apps/native/src/blocks/form/location/page.ts`: the picker's bar. `apps/native/AGENTS.md`: the rule about the title.
- No entity module, route, table or text changes, and nothing in `apps/web`. JavaScript only: no new native build is needed.
- Client-breaking: nothing.
