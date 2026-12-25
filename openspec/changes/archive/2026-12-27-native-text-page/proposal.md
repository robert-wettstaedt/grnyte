# Proposal

## Why

An ascent's notes, and later the descriptions of areas, blocks and routes, are long texts. A field that grows inside the
form needed a native module of our own to keep the typed line above the keyboard, and the rich text editor that comes later
(#1544) could not have used it. A long text gets a page of its own instead (#1540).

## What Changes

- `PageField`, a row of a form: its label, the first three lines of the text, "Optional" or an error, and an arrow. A tap
  opens the page.
- `TextPage`, the text area that fills this page: plain text on the system's own text view.
- `FieldRow` puts a control below its label on Android too, which only the iPhone's did.

Both stand under `apps/native/src/forms/fields/page/`, with stories. No screen uses them yet: the first is the ascent form
(#1541).

Nothing here is client-breaking: no route, server call, mutator or synced table changes, and no native module.

## Non-goals

- Markdown, its toolbar, preview and mentions (#1544). That editor takes the place of `TextPage`, and `PageField` stays.
- The page's bar and its place in a form with several pages: each form's `_layout.tsx` has them.
