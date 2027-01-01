# Proposal

## Why

A form of the native app whose row is not read yet holds no values (#1988), but its fields cannot say so: `undefined`
already means "empty" in the optional fields, so a row without its value invites the person to add one. The add and
parking forms, the regions and the grey bars of a waiting form all need a field that can show "no value yet".

## What Changes

- Every field that an edit form shows takes "no value yet" in its props: it shows its label and no value, prompt or
  invitation, and takes no change.
- The value that arrives is written into the field without counting as typed text.
- The field lists of the edit forms (area and block, route, ascent) take a form without values.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `interface/native-forms`: a field whose value is not there yet.

## Non-goals

- Grey bars in place of values, and the two texts of a waiting form: a later change under #1926.
- Which forms wait and when: #1988.
- The choice, the menu and the switch: no form of an unread row draws them.
- The web app.

## Impact

- `apps/native/src/forms/fields/`, `forms/edit/EditFields`, `forms/story.harness`, `route/form/RouteFields`,
  `ascents/form/AscentFields` with its temperature, `blocks/form` (location field, `BlockScreen`).
- No server, sync or shared package change.
