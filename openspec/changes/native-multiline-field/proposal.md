# Proposal

## Why

The forms' `TextField` holds one line. The notes of an ascent (#1541) need several, and so do the descriptions in the
editor forms (#1319). The field comes first, on its own, so that it can be checked before a screen uses it.

## What Changes

- `TextField` (`apps/native/src/forms/fields/text/`) learns `multiline`: it starts three lines high, grows with its text
  up to a limit and then scrolls inside, and the return key starts a new line.
- Label, "Optional", hint, error and focus work as in the one-line field.
- The form's page keeps the line being typed above the keyboard, on both systems. Neither does so by itself for a field
  that grows. On iPhone this takes a small local module, so a development build from before it only lacks the scrolling.
- Stories for each state of the taller field.

Nothing here is client-breaking: no route, server call, mutator, synced table or message changes.

## Non-goals

- Markdown: toolbar, preview, mentions (#1544).
- A screen that uses the field (#1541).
- A counter or a limit of characters: the notes and the descriptions have none.
