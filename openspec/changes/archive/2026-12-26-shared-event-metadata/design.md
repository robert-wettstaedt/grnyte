# Design

## Context

See `proposal.md`. The three modules import nothing but each other and the type `Coords`, so they fit the shared
package's rules as they are.

## Decisions

1. **Move, no copy and no re-export.** Every importer names the shared module and the web file goes. A copy would let the
   app read a format the server no longer writes.
2. **`Coords` comes with `geo/coords.ts`.** `geo/distance.ts` has the same type as a private one and imports it from
   there. The web's `Coords` in `map/base/map.ts` stays: it fits by its shape, and moving it would touch every map file.
3. **`metadata.ts` starts `entities/feed/event/`**, where the next two pull requests put the rest of the rules.

## Risks / Trade-offs

- A database script imports by relative path because it runs outside Vite. A package import has to resolve there too: the
  script is loaded once in the verification.
