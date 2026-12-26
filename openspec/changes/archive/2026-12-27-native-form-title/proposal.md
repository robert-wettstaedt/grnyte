# Proposal

## Why

Every form draws its title above the fields and leaves its top bar empty. The title scrolls away, and then nothing says
which form is open; the empty bar also looks like a mistake (#1591). The system's own forms, such as New Event, name the
form in the bar.

## What Changes

- `FormBar` shows the title in the bar on both systems. Its `shown` option goes.
- `FormBody` draws a title only for a page that gives it one, and keeps the line under it: the route and its grade in the
  ascent form.
- On Android, where a large text size leaves the bar no room, `FormScreen` puts the title above the fields again instead of
  letting the bar cut it.
- The ascent form is called "New ascent" / "Neue Begehung", which is short enough for the bar: one new message,
  `ascents_form_newTitle`. The PWA keeps its text.
- `apps/native/AGENTS.md` says where a title stands and how long it may be.

It builds on the ascent form (#1541), which adds `shown` and the first line under a title.

Nothing here is client-breaking: no route, server call, mutator, synced table or native module changes.

## Non-goals

- The sign-in pages. They have no form bar and keep their title in the page.
- The system's large title, which shrinks into the bar.
- The color that Material gives a bar once the page has scrolled. The bar keeps the look it has.
- Shorter titles for the forms that do not exist yet. Each brings its own.
