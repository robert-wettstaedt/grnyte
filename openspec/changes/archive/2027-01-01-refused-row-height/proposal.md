# Proposal

## Why

On the iPhone a form scrolls to the first refused field and shows its error under the label (#1965). When the row was scrolled out of view
shortly before, it comes back with its old height: the label stands against the divider and the error against the card's lower edge. It stays
like that.

Measured on `develop`, in the story `forms-formbody--refused`: after the same scroll the number's row was 64 pt high instead of 83.7 in 9 of 9
tries. A card that #1800 added to the story moved the number away from the place where it happens, and hid the fault there. The issue suspected
the sheet of the number. It is not the cause: the same happened to a menu, a page row and a number without its sheet, put in the same place.
SwiftUI keeps the height it measured for a row that has just left the screen, and does not measure it again when its content grows.

## What Changes

- A row that gets or loses an error by a check is a new view for SwiftUI, which measures it: `useRowKey` gives the `key` for the row's outermost view. It covers
  the number, grade, rating and date in a sheet, the menu, toggle, required date, ascent type, the rows that open a page, and the rows of a
  location.
- The `key` changes with a check of the form (a press or a refusal) that brings or takes the row's error, never with the value: a switch, a
  menu or a calendar that is being used stays the same view. An error that goes while the row is out of view leaves no gap either.
- `useCheck` tells a refusal of a value that was changed since the form opened in the first render that brings it, not in the second. It is
  shared with Android, where nothing one can see changes.
- The story has the number back where the fault happens.

**Look:** no new look. The row gets the height that it has today when it is refused in view. Effort small, deviation none.

**Motion:** a row that is refused in view turns red and grows at once, as before. Checked in a recording before and after.

**PWA:** the browser lays the page out again by itself, so it has no such fault.

**Checked first:** `fixedSize` on the row changes nothing. A `key` inside the button of a row is not enough, it has to be on the outermost view.

## Non-goals

- The scrolling to the refused field.
- Text fields. They were right in 3 of 3 tries in the same place, and a new view would close the keyboard.
- Android, whose rows are other modules.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `interface/native-forms`: a field refused out of view has the height of one refused in view.

## Impact

- `apps/native/src/forms/` and one row of `src/blocks/form/`, iOS only. JavaScript only, no new native build.
- No entity module, route, table, text or address changes, and nothing in `apps/web` or `packages/shared`.
- Client-breaking: nothing.
