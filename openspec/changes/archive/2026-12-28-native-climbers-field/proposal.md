# Proposal

## Why

The form that edits a route (#1734) needs a field for the first ascensionists. The web has one. The native app only has the
map filter's list, which cannot take a new name.

## What Changes

- `FirstAscensionistsField`, a row of a form: "First ascensionists", the chosen names below it, "Optional" and an arrow. A tap
  opens the page.
- `FirstAscensionistsPage`, what stands on that page: a search, those already chosen, the reader as "Me" and the region's other
  first ascensionists. A tap chooses or takes off. A name that nobody in the region has can be added as new.
- The search field of the map filter's page of first ascensionists moves to `apps/native/src/ui/search/`, so that both pages
  use it.

Nothing here is client-breaking: no route, server call, mutator or synced table changes, and no native module. No new text:
the web's `routes_form_fa*` and the existing `filter_*` and `common_*` messages say all of it.

## Non-goals

- Any screen that uses the field, with the page's bar, its question before a change is dropped, the read of the region's first
  ascensionists, and the save (#1734).
- The year of the first ascent, a field of its own.
- The match of names with a capital umlaut on the device (#1736).
- Renaming what older code calls a climber: the shared `climbers.ts` and the map filter's `ClimberList`. The code of this
  change says "first ascensionist", as the web does for the entity and its labels.
- Letter avatars in the rows.

No spec changes: nobody reaches the field before #1734.

## Impact

`apps/native/src/forms/fields/firstAscensionists/` (new) and `apps/native/src/ui/search/` (moved from
`apps/native/src/map/explore/search/`). The field reads and writes no data: the form passes the region's first ascensionists,
the reader and the route's.
