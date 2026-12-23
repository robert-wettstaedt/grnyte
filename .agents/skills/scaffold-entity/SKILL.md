---
name: scaffold-entity
description: Scaffold a new synced entity module in this app (apps/web/src/lib/entities/<domain>/<name>/ with model/ and write/). Use when adding a new domain entity, exposing a DB table to the client, wiring queries/resources for a table, or when the user says "add an entity", "create the <X> module", "sync X", or "load/query <table> on the client". Writes are custom mutators.
---

# Scaffold an entity module

A domain entity is a folder under `apps/web/src/lib/entities/<domain>/<name>/` (`guidebook`, `logbook`,
`membership`, `feed`, `moderation`). Every module follows the same template.
**`apps/web/src/lib/entities/guidebook/area/` is the reference implementation: read it first and mirror
it**, because concrete code drifts and the live module is the source of truth. No folder holds more than 7
modules (apps/web/AGENTS.md).

## Files to create (mirror `area/`)

`model/` holds the read side, `write/` the write side; sub-features get their own folders, never loose files at
the entity root.

In `model/`:

- `dto.ts`: the client-facing shape. A plain, hand-written TS `interface`. Keep it minimal and
  structural; the mapper converts nullable DB columns to `undefined`.
- `mapper.ts`: `toX(row): X`. Maps a row (a synced one through `toZeroRow`, `@grnyte/shared/powersync/rows`) to the DTO. Declare a structural `XRow` input so
  route-level and nested-related rows both flow through it.
- `queries.ts`: `export const <name>QueryDefs = { listX: defineQuery(z.object({...}), <perm>(...)) }`.
- `resources.svelte.ts`: reactive resource factories (`xList(idGetter)`) that map rows via `toX`. A synced
  table reads live through `psResource` over `collections()` (`$lib/sync/powersync/`); rows no stream holds are a
  server read through `createResource` (`apps/web/src/lib/sync/resource/resource.svelte.ts`), not live.

In `write/`: `writes.ts` (what components call), `mutators.ts` and `mutators.server.ts`, and `queue.ts` when the
mutator is queueable. A queue entry the native app also uses goes to `packages/shared/src/entities/<domain>/<name>/queue.ts`,
with the zod schema of its args in `schema.ts` beside it.

In `packages/shared/src/entities/<domain>/<name>/`: `permissions.ts` and its test, only if the UI gates on it.
`canEditX`/`canDeleteX` take `readonly RegionAccess[]` and wrap
`checkRegionPermission(userRegions, [REGION_PERMISSION_*], x.regionFk)` from `#entities/membership/region/permissions`.
Import them from `@grnyte/shared/entities/<domain>/<name>/permissions`.

## Wiring steps

1. Register the query defs in `apps/web/src/lib/sync/zero/query/queries.ts` (read it: per-entity `*QueryDefs` are
   combined into the aggregate `queries` object; `QueryRow<typeof queries.listX>` derives the row type).
2. Permission wrappers live in `apps/web/src/lib/sync/zero/query/permissions.ts`:
   - `regionMemberCan(({ args, ctx }) => zql.<table>.where(...))` for region-scoped reads.
   - `relatedRegion(ctx)` → `r`, used to region-filter `.related(...)` sub-queries.
3. If the table carries a `regionFk`, add it to `regionTables` in `apps/web/src/lib/sync/zero/query/permissions.ts`.
   That one list is both the array and the `RegionTable` union, and being on it is what makes
   `regionMemberCan` / `relatedRegion` accept the table at all.
4. To sync it, add its stream query to `deployment/powersync/sync-config.yaml` (the tenancy boundary for
   synced reads, pinned by `apps/web/src/lib/sync/powersync/streams/streams.server.test.ts`) and run `npm run generate:powersync -w @grnyte/web`.
5. Typecheck until clean (beside a running dev server, `../../node_modules/.bin/svelte-check --tsconfig ./tsconfig.json` from `apps/web`, see its AGENTS.md).

## Gotchas (these are the ones that cost time)

- **Writes are custom mutators**: client def in `write/mutators.ts`, server def in `write/mutators.server.ts` wrapping
  a gated `*.server.ts` body in `asCaller`, both aggregated in `apps/web/src/lib/sync/zero/mutators*.ts`. Components write
  through `write/writes.ts` only. Mirror `area/`; `apps/web/AGENTS.md` has the rules,
  `apps/web/.claude/rules/write-queue.md` those for queued mutators.
- **Cardinality-one `.related()` returns a single object, not an array** (`row.bunnyStream?.source`,
  `topo.file?.path`). Only `cardinality: 'many'` relations are arrays (`(row.files ?? []).map(...)`).
- **`relatedRegion`'s `r` only accepts tables in the `RegionTable` union.** A related table that
  isn't a member (e.g. `bunnyStreams`) can't take `r`: use `.related('x')` with no filter; the
  parent row is already region-scoped and RLS re-checks server-side.
- **Defaulted DB columns come back nullable in the row type** (`createdAt: number | null` even when
  `NOT NULL DEFAULT now()`). Coerce in the mapper (`row.createdAt ?? 0`).
- DTOs are structural: growing an existing DTO/mapper (adding fields) is non-breaking, so extend
  rather than fork when a screen needs one more field.

## New table too?

If the entity needs a new DB table, that's the schema pipeline: use the `schema-change` skill
first (schema.ts + RLS policies + drizzle/zql/powersync regen + migrate), then scaffold the module here.
