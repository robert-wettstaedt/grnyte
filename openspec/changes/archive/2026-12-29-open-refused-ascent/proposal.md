# Proposal

## Why

When the server refuses an ascent that was logged or edited offline, the native app says so in a notice, but the person
can only share the words or discard them (#1803). Their other values are lost, and the notice's own text may ask them to
open the change. The rules behind it (#1802) and both ascent forms (#1800) are there; what is missing is the way in.

## What Changes

- The notice of a refused ascent gets the button "Open", for a new ascent and for an edit, as long as the route or the
  ascent is on the device.
- Open shows the ascent's form with the refused values and says why they were refused: at the field that the server
  named, as the choice between both versions on a conflict, or else in the line above the fields.
- Saving again makes one ascent, sends what waited behind it, and the notice goes by itself. Left without saving, the notice
  is back. The form asks before it is left only when something was changed since it opened.
- "Edit" on an ascent whose edit was refused opens the same form.
- The notice slides out when a form opens, instead of vanishing.
- "Share" shows where the web app shows "Copy": not beside Open on an edit, whose form holds all the words.

Tables read from the device: `write_outcomes`, `ascents`, `routes`. Mutators: `ascents.create` and `ascents.update`, through their
existing queue entries. The two form addresses take an optional `?restore=<id>` as in the web app. No server route, remote function,
mutator, table or web address changes, so nothing is client-breaking.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `logbook/native-ascent-form`: opening a refused ascent from its notice or from "Edit", why it was refused, and leaving the form.
- `interface/native-forms`: a form that opens with a refused write tells the reason without a dialog.

## Impact

- `apps/native/src/ui/refusals/` (the card, the list), `apps/native/src/forms/refused/`, `apps/native/src/forms/edit/useEditForm.ts`, the check of a form's fields,
  `apps/native/src/ascents/form/`. The notice serves every kind of refused write, the hook every edit form.

## Non-goals

- Open for comments, areas, blocks and routes, and a Copy button (#1475).
- The line "Your offline edit was not saved" on the ascent's row, which the web app has.
- Temperature, humidity, photos and videos (#1542, #1635).
