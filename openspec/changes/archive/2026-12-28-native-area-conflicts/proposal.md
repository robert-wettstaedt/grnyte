# The choice between two versions, in the area form

## Why

When someone else changed the same field of an area while its native form was open, the save ends with "Someone else changed
it before you". Saving again is refused again, because the form still names the old value as the one it replaces. The
person has to close the form and type everything anew.

The rules for a conflict are in `packages/shared/src/forms/conflicts.ts`, and the row with the choice is `ConflictField`
(`apps/native/src/forms/conflict/`). No form uses them yet.

## What Changes

- A refused save that names conflicts keeps the form open and shows them: a line above the fields that counts them, and at
  each field who changed it, when, and the choice between "Mine" and the other version.
- As soon as a field has a conflict, name and description each stand in a card of their own.
- Choosing a version puts it into the field, for the description as well. Typing over the other version makes it the own one.
- Saving again names the version the person was shown as the one it replaces: "Mine" replaces it, the other version sends nothing
  for that field, and a third save in between is refused instead of overwritten.
- The part that keeps the conflicts is a hook for every edit form to come (block, route).

## Non-goals

- Opening an edit that was refused later, after the form was closed or while offline (#1475).
- The ascent form: it only creates (#1543 brings its edit).
- Pins and topo lines.
- Any change of the web app. It overwrites a third save in between unseen; that is its own issue.
- Fades under reduced motion for what comes and goes (#1675).

## Impact

- `apps/native/src/areas/form/`, `apps/native/src/forms/actions/useQueuedSave.ts`, a hook and its rules in
  `apps/native/src/forms/conflict/`, the fade of the text in `PageField`, and on both systems the motion of `FormBody` and
  `FieldGroup`, which every form uses.
- No table, URL, remote function, manifest or text changes. `queued_conflictCountEditing` exists in both languages.
