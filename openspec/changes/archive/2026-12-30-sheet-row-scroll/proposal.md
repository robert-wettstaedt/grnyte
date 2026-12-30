# Proposal

## Why

A person types a name in a form, scrolls down and taps the grade. On Android the form scrolls away under the opening sheet, back to the name,
and the grade is out of view when the sheet closes (#1938). The iPhone has the same fault at another moment: its form stands still while the
sheet opens, but when the sheet closes, the keyboard comes back and the form scrolls to the name.

## What Changes

- A sheet, a question dialog and a page of a form close the keyboard before they open, on both systems. The form behind stays where it is, and the tapped row is
  where it was when what opened closes.
- The keyboard stays closed afterwards. Until now it came back by itself. A person who wants to type on taps the field again.

It holds for the sheet of every field (grade, rating, number, optional date), for every `Sheet`, such as "How to rate", for every question
that the app asks with `confirm`, such as whether to open the settings for the location, and for every page that a form opens (description,
tags, first ascensionists, notes, location).

## Non-goals

- The menu of a choice. It has no such fault on either system, see the design. The required date has none on Android; on the iPhone it does, see the design.
- The end of a form. With the keyboard open a form scrolls further than without it. When the keyboard closes there, the form moves down to its
  end, as after closing the keyboard by hand.
- A notice with only "OK" (`notify`). In a form it follows a save, and the save has closed the keyboard already.
- Sheets that are routes, such as the layers of a map. None opens from a page of a form that has a text field.
- The temporary notice of an app update, which opens by itself and goes away with its replacement.
- Which fields a conflict merges (#1929) and how a conflict looks (#1928).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `interface/native-forms`: a form stands still behind a sheet, a question and its own pages.

## Impact

- `apps/native/src/forms/`, `src/ui/sheet/` and `src/ui/confirm/`, perhaps one line in `src/blocks/form/`. JavaScript only, so no new native
  build is needed.
- No entity module, route, table, text or address changes, and nothing in `apps/web` or `packages/shared`.
- Client-breaking: nothing.
