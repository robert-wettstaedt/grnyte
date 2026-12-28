# Proposal

## Why

A wrong block name or a missing note on its landing is noticed at the rock, on a phone. The native app shows blocks on
its map but cannot change one (#1713). The save code is shared since #1648, and the area's form (#1647) set the shape.

## What Changes

- A form at `/blocks/<id>/edit` changes a block's name and description, offline too. Both are optional. The description
  is plain text on a page of its own.
- It opens from "Edit" in a "More" menu, which an open block on the map gets as areas and sectors have it. The menu's
  other entries say that they are not built yet.
- When someone else changed the same field meanwhile, the form offers the choice between both versions.
- It says so when the block is not on the device, and when the reader may not edit it.
- What the area's form and this one share moves from `apps/native/src/areas/form/` to `apps/native/src/forms/edit/`. The
  area's form looks and works as before.

It reads the synced table `blocks` from the device and writes through the existing mutator `blocks.update`. Nothing is
client-breaking: no remote function, mutator, table or address of the web app changes. The native app starts to use a
mutator that must then keep answering for its builds.

## Capabilities

### New Capabilities

- `guidebook/native-block-form`: changing a block's name and description in the native app, and the way to the form.

## Non-goals

- The block's location (#1655). A save here leaves it as it is.
- Topos, photos and files.
- Adding, moving, merging, reordering and deleting a block, and reporting it.
- The Markdown editor with mentions and references (#1544). Markdown already in a description stays as it is.
- Opening a refused edit again from its notice (#1475).
- A form that builds itself from a description of its fields. The route's form (#1651) has fields of its own.
