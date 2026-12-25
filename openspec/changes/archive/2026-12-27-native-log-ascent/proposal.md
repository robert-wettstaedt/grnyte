# Proposal

## Why

An ascent is logged at the block, on a phone, often without a connection. The native app has the fields and the queue for
it, but no page that puts them together (#1541, first of the four pieces of the ascent form).

## What Changes

- A page at `/routes/<id>/ascents/add` logs a new ascent: type, grade, rating, date and notes as plain text. It is a form
  in the `(modals)` group like every other, and works offline.
- The route's name and grade stand under the title.
- The page says so when the route is not on the device.
- With a connection, saving waits for the server for up to 10 seconds, and a refusal shows on the form. Without one, or
  without an answer in time, the form closes and a toast says that the ascent is saved on this device.
- The reader's grades and scale come from one hook, which two map modules now read on their own.
- The temporary sample form of one page goes, as this is the first real one.

It reads `routes`, `grades` and `user_settings` from the device, and writes through the existing mutator
`ascents.create`. Nothing is client-breaking: no route, remote function, mutator or table changes, and the address is the
one the web has.

## Capabilities

### New Capabilities

- `logbook/native-ascent-form`: logging a new ascent in the native app.

## Non-goals

- The button that opens the page from the topo viewer: a change of its own for the same issue, once the viewer (#1298) is
  merged. Until then only a link opens the page.
- Temperature, humidity and the forecast's values (#1542).
- Editing, deleting and reopening a refused ascent (#1543).
- Earlier notes, Markdown and mentions (#1544).
- Photos and videos.
- The temporary form with steps stays until a real form has steps.
