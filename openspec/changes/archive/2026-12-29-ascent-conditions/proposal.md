# Proposal

## Why

An ascent can carry the temperature and the humidity it was climbed in. The native app shows both on an ascent, but its
forms cannot enter or change them (#1857). A member has to open the web app for it.

## What Changes

- The form that logs an ascent (`/routes/<id>/ascents/add`) and the one that edits it (`/ascents/<id>/edit`) get two optional fields, temperature and humidity, between the date
  and the notes. Both are typed, or changed with minus and plus.
- The temperature is shown and typed in the reader's unit and stored in whole degrees Celsius, as in the web app.
- An edit sends either value only where it changed. When someone else changed the same value meanwhile, the form offers the
  choice between both versions at that field.
- A refused ascent that is opened again has both values.

It reads and writes the columns `temperature` and `humidity` of the synced table `ascents`, through the existing mutators
`ascents.create` and `ascents.update`, which take both already. Nothing is client-breaking: no address, remote function,
mutator, table or `manifest.id` changes.

## Capabilities

### Modified Capabilities

- `logbook/native-ascent-form`: both forms have the two fields, and an edit no longer leaves them out.

## Impact

- `apps/native/src/ascents/form/`: the fields, the values that both forms hold, and the code that reads and saves them.
- `apps/native/src/forms/fields/number/`: the shared number row takes another version of its value, and stacks where a long label
  leaves the number no room.
- #1803 (open a refused ascent) changes `AscentSteps.tsx` and `AscentEditSteps.tsx` too and merges first. This change
  rebases onto it.

## Non-goals

- Filling the fields in from the forecast (#1542), and reading the forecast on the device (#1858).
- Photos and videos (#1635), earlier notes (#1544).
- Any change to the web app.
