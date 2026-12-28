# Proposal

## Why

A wrong grade, a missing tag or an unknown first ascent is noticed at the rock, on a phone. The native app shows routes but
cannot change one (#1734). Its save code (#1651), the tags field (#1649) and the first ascensionists field (#1650) are there;
the page that puts them together is missing.

## What Changes

- A form at `/routes/<id>/edit` changes a route's name, description, grade, rating, tags, first ascensionists and the first
  ascent's year, offline too. Every field is optional.
- The description, the tags and the first ascensionists each open a page of the form.
- "How to rate" below the stars opens a sheet that says what to weigh.
- "Edit" in the "More" menu of a route's page opens the form instead of the "not built yet" notice.
- When someone else changed the same name, description, grade, rating or year meanwhile, the form offers the choice between
  both versions. Of tags and first ascensionists only the member's own additions and removals are applied.
- It says so when the route is not on the device, and when the reader may not edit it.

It reads the synced tables `routes`, `routes_to_tags`, `routes_to_first_ascensionists`, `first_ascensionists`, `regions`,
`users` and `grades` from the device and writes through the existing mutator `routes.update`. Nothing is client-breaking: no
remote function, mutator, table or address of the web app changes. The native app starts to use a mutator that must then
keep answering for its builds.

## Capabilities

### New Capabilities

- `guidebook/native-route-form`: changing a route's own fields in the native app, and the way to the form.

## Impact

- `apps/native/src/route/form/` (new), the modal routes below `app/(modals)/routes/[id]/edit/`, and the route page's menu.
- `packages/shared/src/entities/guidebook/route/was.ts`: two comparisons it already makes get exported.
- Builds on `useEditable` and `EditNotice` of #1727, so it is merged after it.

## Non-goals

- The route's line on a topo, photos, videos and files.
- Adding, moving, merging and deleting a route.
- The Markdown editor with mentions and references (#1544). Markdown already in a description stays as it is.
- Opening a refused edit again from its notice (#1475).
- The list of routes with a similar name: the web shows it only when a route is added.
