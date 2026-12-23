# Map: one copy of the remaining marker rules, and names placed faster

## Why

Both apps draw markers by the rules in `packages/shared/src/map/markers/`, but some rules still exist twice: where a
name starts, which names always show, the box a selection must show, the layers of a marker's plate and the number in
a donut. A change to one app silently leaves the other behind (#1434).

The same code places the names of a region, and on a very large one the native app does not respond for over a second
while it runs (#1471).

## What changes

- The name rules, the selection's box, the plate and the donut's number move to the shared package. Each app keeps only
  what its map library or canvas needs.
- In the native app, a name that starts past its own outline hangs from the outline's edge, so it no longer touches the
  outline while the map rests between two whole zooms.
- The native layer component is split by what it draws, and the ids of the name layers are written once.
- Placing names reads each outline once and allocates far less.
- Small ones: the glyph files get a version made from their content, the glyph script's font package is declared where it
  is used, and a parking glyph that cannot be drawn fails like a donut does.

`map/markers` already asks for all of it: "The web and native apps follow the same rules", and "Where the outline of its
own area or sector would run through a label, the label SHALL start past it". This change adds no requirement of its
own, so it carries no spec.

## Touches

- `packages/shared/src/map/markers/`: `names.ts`, `look.ts`, `donut.ts`.
- `apps/web/src/lib/map/markers/`: `layers.ts`, `styles.ts`, `svg.ts`.
- `apps/native/src/map/markers/`, `apps/native/src/map/glyphs.ts`, `apps/native/scripts/glyphs.mjs`,
  `apps/native/assets/glyphs.json`, `apps/native/package.json` and the root lockfile.
- No table, route, remote function, mutator or `manifest.id`, so nothing is client-breaking.

## Non-goals

- Any change to how the web's map looks or behaves.
- Making the web hang names from an outline: it comes to rest on whole zooms and draws names again there.
- Moving the layout off the JavaScript thread, or splitting it into pieces.
- Moving `makeRoom` to the shared package: the web places all names again for a selection, and only the native app needs
  to move few.
