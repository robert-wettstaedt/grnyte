# Proposal

## Why

The form that edits a route (#1734) needs a field for its tags. No field of the native app takes several values yet.

## What Changes

- `TagsField`, a row of a form: "Tags", the chosen tags below it, "Optional" and an arrow. A tap opens the page.
- `TagsPage`, what stands on that page: every tag with a checkmark. A tag the region has removed since stays in the list
  while the route still carries it, so that it can be taken off. #1734 puts it between its bar with "Done".
- `TagSection`, the list itself. The map filter's page of tags shows the same one, in place of its own `TagList`.
- On Android the rows of that list, and those of the filter's climbers, get Material's checkbox in place of a bare
  checkmark.

Nothing here is client-breaking: no route, server call, mutator or synced table changes, and no native module. No new
text: `routes_form_tagsLabel` and `routes_form_tagsHint` exist.

## Non-goals

- Any screen that uses the field, with the page's bar and its question before a change is dropped, and the save (#1734,
  #1651).
- Editing a region's tags.
- Hiding the field in a region without tags: the form decides that, as the map filter does.

No spec changes: nobody reaches the field before #1734.

## Impact

`apps/native/src/forms/fields/tags/` (new) and the lists of `apps/native/src/map/explore/filter/`. The field reads and writes
no data itself: the form passes the region's tags and the route's.
