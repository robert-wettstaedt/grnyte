# Proposal

## Why

The native app (#1147) needs the PowerSync client schema and SQL that today live inside the PWA's `src/lib`, so
the repo becomes a monorepo with a web app, a native app and one shared library (#1146). The split moves every
file anyway, which is the moment to fix the folder structure: 48 of 119 folders under `src/lib` hold more than 7
modules (a file with its tests, stories and fixtures counted once), up to 56 (`components`), 39 (`powersync`)
and 31 (`entities/region`).

## What Changes

- The PWA moves to `apps/web` as `@grnyte/web`, content unchanged, with npm workspaces at the root. Root scripts
  delegate to it; `.env` moves with it.
- A new package `packages/shared` (`@grnyte/shared`, private, raw TypeScript through `exports`, no build step)
  takes the PowerSync client side: the generated schema, the local tables, the SQL and its row helpers. The
  server's stream config stays in `deployment/powersync/`, where the VPS workflow deploys it.
- `src/lib` is reorganised so no folder holds more than 7 modules (a file with its tests, stories and fixtures
  is one module): sub-feature folders over kind folders, every entity with `model/` and `write/`, components
  owned by one entity moved into it.
- AGENTS.md splits per package; the folder cap becomes a rule there.
- Moving a `.remote.ts` file changes its remote function id. All remote-file moves land in one PR, and each old
  path keeps a shim defining the same exports for one release, so tabs loaded before the deploy keep working; a
  follow-up PR deletes the shims. No URL, route, mutator, `/api/app/v1/*` shape or `manifest.id` changes.
- CONTEXT.md gains the headwords `logbook`, `feed` and `membership`, which name entity domains.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. Nothing a user, the native app or the server API can observe changes, so the change sets `skip_specs`.

## Non-goals

- The native app package `apps/native` (#1147 creates it with its first code).
- Moving the map, topo, push, uploader, message and formatting modules into the library (#1261, #1262, #1263,
  #1300, planned in `add-native-app`).
- A task runner (Turborepo, Nx), pnpm, or a separate database package.
- Any behaviour, copy or i18n change; no schema change.
- Reshaping `src/routes` (its shape is the URL).

## Impact

- Every tracked file under `src/`, `static/`, `e2e/`, `drizzle/`, `stryker/`, `memlab/`, `.storybook/`,
  `scripts/powersync/` and the app's root configs moves under `apps/web/`; generated GoTrue templates are
  written to `apps/web/emails/`.
- Agent sandbox: the read-deny on `.env` must cover `apps/web/.env` before the file moves.
- Every entity module under `src/lib/entities/` and every
  folder under `src/lib` over the cap is reorganised; routes under `src/routes` change only their import lines.
- Tables: none. Migrations move with `drizzle/`; their content is unchanged.
- Remote functions: the files moved in the remote-move PR are listed in `tree.md`; each keeps its old id through a shim for one release.
- Deploy: the Vercel project's Root Directory becomes `apps/web` when the move merges; branches not yet rebased
  fail their previews until they are.
- Tooling paths: CI workflows, `ci/local.sh`, fallow config and baselines, Stryker, the PowerSync schema generator,
  `deployment/announce.ts`, the secrets script, Storybook, Playwright, Paraglide, Drizzle Kit.
- Dependencies: the web app's move to `apps/web/package.json`; `@grnyte/shared` declares `@powersync/common`.
- Docs: AGENTS.md (split), CONTEXT.md, README.md, the project skills, and active OpenSpec changes get the new
  paths; archived changes keep theirs.
