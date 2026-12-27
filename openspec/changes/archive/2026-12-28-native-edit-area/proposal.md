# Proposal

## Why

A wrong name or a missing access note is noticed at the rock, on a phone. The native app shows areas on its map but
cannot change one (#1647). It is the first of the three edit forms, so blocks (#1648) and routes (#1651) copy its shape.

## What Changes

- A form at `/areas/<id>/edit` changes the name and the description of an area or a sector, offline too. The description
  is plain text on a page of its own, like an ascent's notes.
- It opens from "Edit" in a "More" menu, which the open place on the map gets for areas and sectors.
- It says so when the area is not on the device, and when the reader may not edit it.
- `areas.update` joins the writes that both apps queue. The web app behaves as before.
- What the ascent form built for itself and every edit form needs (reading its row, the page that says why there is no
  form, the page for a long text) becomes shared form code.

It reads `areas` from the device and writes through the existing mutator `areas.update`. Nothing is client-breaking: no
remote function, mutator or table changes, and the address is the one the web has. The native app starts to use a mutator
that must then keep answering for its builds.

## Capabilities

### New Capabilities

- `guidebook/native-area-form`: changing an area's name and description in the native app, and the way to the form.

## Non-goals

- Location, parking, topos, photos and files.
- Adding, moving, merging and deleting an area, reordering its blocks, and reporting it.
- The menu for a block (#1648), a route (#1651) and parking.
- The Markdown editor with mentions and references (#1544). Markdown already in a description stays as it is.
- Choosing between two versions when someone else changed the same field (#1652). Until then the form shows the reason.
- Opening a refused edit again from its notice (#1475).
