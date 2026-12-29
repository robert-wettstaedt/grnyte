# Proposal

## Why

On the iPhone a form that refuses a field scrolls back to it only sometimes. Otherwise a dialog names the field, and the person
has to find it. The cause is measured (#1784): iOS removes the rows of a form that are far out of view, and a removed field
cannot take the focus that would scroll to it.

## What Changes

- On the iPhone and the iPad a form scrolls to the first field that is refused or missing, whatever kind of field it is and
  however far away. A field with a keyboard then takes the focus, and the form keeps the error below it clear of the keyboard.
- No dialog names a refused field on iOS any more. A field that takes no focus is read out by VoiceOver instead.
- A refusal that belongs to no field of the page keeps its dialog. So does Android for a field without a keyboard, as today.
- A block's location shows its error in red, whether a location is set or not. So far it has a muted hint at most.
- A small local native module adds what Expo UI lacks: a modifier around SwiftUI's `ScrollViewReader`.

It concerns every form that uses the shared fields: route, block and area, logging an ascent, and the sign-in pages.

## Non-goals

- How a conflict is told. It keeps its own message.
- Any change to how an error looks, except at a block's location, which shows none so far.
- Any other change to Android.
- Contributing the modifier to Expo UI.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `interface/native-forms`: a new requirement, that a form brings a refused field into view.
- `guidebook/native-route-form`: the scenario of a refusal while scrolled away no longer asks for a message where a field can be
  scrolled to.

## Impact

- `apps/native`: `modules/scroll-to-row/` (new), `src/forms/`, `src/auth/ui/AuthPage.tsx` and the location section of the
  block form in `src/blocks/form/`. No entity module, route, table, text
  or address changes, and nothing in `apps/web`.
- A new native module changes the runtime version, so the change arrives with a new app build and not as an update of an
  installed one. An older build never gets the JavaScript that asks for the modifier.
- Client-breaking: nothing.
