# Proposal

## Why

On Android a form that refuses a field without a keyboard, or misses one, opens a dialog that names the field, also when the field is in
view and red already. Reported for an ascent saved without its type: the dialog repeats what the field says (#1925). The iPhone has
scrolled to the field instead since #1784, and Android was left as it was.

## What Changes

- On Android a form scrolls to the first field that is refused or missing, whatever kind of field it is. No dialog names a field any more.
- A field that is typed in still takes the focus, and the form keeps the error below it clear of the keyboard.
- A screen reader reads out a field that takes no focus, and what is wrong with it, as on the iPhone.
- What only served the dialog for fields is removed.

It concerns every form that uses the shared fields: logging and editing an ascent, route, block and area, and the sign-in pages.

## Non-goals

- A refusal that belongs to no field of the page keeps its dialog, and so does "Move on the map", which has no fields.
- How a conflict is shown (#1928), and which fields a conflict merges (#1929).
- How an error looks.
- Any change to the iPhone's forms.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `interface/native-forms`: bringing a refused field into view, and no dialog for a field, hold on Android as on the iPhone.

## Impact

- `apps/native/src/forms/` and the Android row of a block's location in `src/blocks/form/`. JavaScript only, so no new native build is needed.
- No entity module, route, table, text or address changes, and nothing in `apps/web` or `packages/shared`.
- Client-breaking: nothing.
