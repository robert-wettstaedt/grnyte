# Share the rules that say what an edit changed

## Why

The web's "Show changes" lists what an edit changed. The app shall get the same list (#1673). What each line says is decided
by `changeViews` on the web, and a copy in the app would drift.

## What Changes

- `changeViews` and its tests move from the web's `feed/event/change/change.ts` to
  `packages/shared/src/entities/feed/event/change/change.ts`. The folder above it is full, so the rules get their own.
- It still returns message keys and raw values. No rule and no sentence changes.
- Its two web types become small types of the library that name only what the rules read: `ChangeTopo` (the photo's path and
  size, and its lines with route, grade and points) and `ChangeEntity` (a card's entity plus the approach paths of an area).
  The web's `TopoView` and `EventEntity` fit them as they are.
- `diff`, which finds the changed words of a text, moves from the web's dependencies to the library's, in the same version.
  Nothing else on the web uses it.
- The web's card, its list of changes and their tests import the rules from the library.

## Non-goals

- Anything the app shows. The button, the list and its sketch are #1673.
- A new rule, a new sentence or another look on the web.
- The web's formatters for dates, roles and units in `EventChanges.svelte`. They need the reader's language.

## Capabilities

None new or modified: no behaviour changes, so the change skips specs.

## Impact

- Entity module on the web: `feed/event`. No route and no table.
- No URL, remote function or mutator changes, so an open tab notices nothing across the deploy.
- The app does not import the rules yet, so `diff` is not in its bundle.
