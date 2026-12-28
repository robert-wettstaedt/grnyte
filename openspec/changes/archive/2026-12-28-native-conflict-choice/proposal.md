# A choice between two versions of a field, for the native forms

## Why

Two people can change the same field at the same time. The server then refuses the second save and names the fields. The
web's edit forms show both versions and let the person choose. The native app gets its first edit form with #1647 (the
area form, in its own pull request, not part of this base). Without this change a conflict there ends in a dialog, "Someone
else changed it before you", and the only way on is to close the form and type everything again.

## What Changes

- A new row for the native forms, `ConflictField`: the avatar of the person who changed the field, who
  and when, and below it the system's segmented control with "Mine" and that person's name.
- `ChoiceField`, which it is built from, can show something else in place of its label, can be switched off, and on
  Android can stand in a group with other fields.
- `Avatar` can show someone who can no longer be named.
- `TextField` can hold another version: when the person switches, its text fades over to the other one.
- Stories for each of its states, on iPhone and Android.

No form uses it yet. Once the area form is merged, the next pull request of this issue keeps the conflicts in the form,
reads the other version from the device and puts the row into the area form.

## Non-goals

- The offline case, where a refused edit is opened again later ("while you were offline"): the native app has no way to
  open a refused edit yet.
- Pins and topo lines, which show both versions on the map or the photo.
- Any change of the web app.

## Impact

- `apps/native/src/forms/conflict/` (new), `apps/native/src/forms/fields/choice/ChoiceField*`,
  `apps/native/src/forms/fields/text/`, one new text in `packages/shared/messages/`,
  `apps/native/src/profile/Avatar.tsx` and the lines about them in `apps/native/AGENTS.md`.
- The profile step of the sign-up uses `ChoiceField` too and must look as before.
- No table, URL, remote function or manifest changes. All texts exist in both languages.
