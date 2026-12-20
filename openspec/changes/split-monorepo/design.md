# Design

## Context

See `proposal.md` for why. Today one npm package at the root holds the PWA: `src/`, `static/`, `e2e/`,
`drizzle/` and the app's configs, with `deployment/`, `ci/`, `openspec/` and `scripts/` beside them. Several
root files reach into the app by path: `vite.config.ts` test globs, `stryker/vitest.config.ts`
(`../vite.config.ts`), `deployment/announce.ts` (`../src/lib/email/...`), `scripts/generate-powersync-schema.ts`,
`ci/local.sh`, `.fallowrc.jsonc` and both fallow baselines, `ci.yml`, `brand/capture/*.sh` and
`brand/stickers/mark.mjs` (write or read `static/`), the Paraglide `project: './project.inlang'`. The other way
round, app tests reach out: `streams.local.server.test.ts` imports `scripts/powersync/client`,
`gotrue.contract.server.test.ts` imports `deployment/authConfig`, and `src/lib/powersync/evaluate.server.ts`
reads `deployment/powersync/sync-config.yaml` from `cwd` when it loads (seven tests, a fixture and the schema generator
import it; `streams.server.test.ts` also reads the file itself), all by paths relative to the file or to `cwd`. The root `tsconfig.json`
is the app's own (it extends `.svelte-kit/tsconfig.json`); there is no repo-wide base. `overrides` in
`package.json` pin `cookie`, `sharp`, `postcss-selector-parser` and `tinypool` for Dependabot alerts, and npm
honours `overrides` only in the root `package.json`. `emails/` is generated, gitignored output of
`src/lib/email/generate.ts`.

Facts the approach rests on:

- Kit 2.70.4 derives a remote function's id from `posixify(path.relative(process.cwd(), file))`
  (`@sveltejs/kit/src/exports/vite/index.js`). A build run from `apps/web` with a file still at `src/...` keeps
  its id; moving the file changes it.
- npm runs a workspace script with the package folder as its working directory, and Vercel builds from the
  project's Root Directory, so both keep `cwd` at `apps/web`.
- Vite's default `server.fs.allow` already covers the workspace root once the root declares `workspaces`.
- `@powersync/web` and `@powersync/node` peer-depend on `@powersync/common` (2.5.0 installed) and re-export it,
  so a schema built from `common` is the same class both SDKs take.
- Expo supports npm workspaces with hoisted `node_modules`; Metro needs no monorepo config since SDK 52. Metro's
  support for package `imports` (`#` paths) is unverified for SDK 58.
- fallow 3.38.1 has no rule on folder size; Vite's performance guide advises against barrel files.

## Goals / Non-Goals

**Goals:**

- `git log --follow` and blame keep every file's history across every move.
- Each PR leaves the app building, testing and deploying.
- The finished tree has no folder over 7 modules outside the exemptions.

**Non-Goals:**

- Changing what any module does. A move commit changes only the paths it must.
- Reaching parity with Turborepo-style caching or affected-only CI.

## Decisions

### 1. Layout and names

`apps/web` (`@grnyte/web`), `packages/shared` (`@grnyte/shared`); `apps/native` (`@grnyte/native`) is #1147's.
All private. npm workspaces (`"workspaces": ["apps/*", "packages/*"]`), hoisted, one lockfile; the native app
will pin one `react` and one `react-native` through root `overrides`. No task runner: root scripts call
`npm run <x> --workspace @grnyte/web`.

Alternatives: pnpm (isolated installs catch undeclared deps, at the cost of a new lockfile, CI and Vercel
install changes); Turborepo or Nx (caching we do not need with one deployable app); `mobile/` beside a root app
(rejected now that no native code exists).

What stays at the root: `openspec/`, `deployment/`, `ci/`, `.github/`, `brand/`, `docs/`, `scripts/issue-sync/`,
AGENTS.md, CONTEXT.md, README.md, prettier and eslint configs (with their plugins as root devDependencies), a new
`tsconfig.base.json` every package's tsconfig extends (`apps/web` as an array with Kit's generated config), `overrides` in the root `package.json`, `.fallowrc.jsonc`
and its baselines. What moves to `apps/web`: `src/`, `static/`, `e2e/`, `drizzle/`, `drizzle.config.ts`,
`stryker/`, `memlab/`, `.storybook/`, `tsconfig.json`, `scripts/generate-powersync-schema.ts`,
`scripts/powersync/`, `scripts/measure-comment-latency.ts`, the vite, svelte, playwright and pwa-assets configs,
`svelte.config.test.ts`, `vitest-global-setup.ts`, `vitest-setup.js`, `vercel.json`, `.env.example`, `.certs/`
(untracked). `emails/` is not moved: it is regenerated into `apps/web/emails/`. `messages/` and `project.inlang`
stay until #1300 moves them into the library; Vercel's "include source files outside the Root Directory" lets the
build read them and `packages/shared`.

### 2. Git history: moves carry no other change

A commit that renames a file changes only the lines the rename forces (import paths, config paths). Edits to
files that do not move may ride along, since they do not affect rename detection. `develop` lands PRs as single
commits, so the rule holds per PR. Behaviour fixes found on the way go to their own PR.

### 3. The move PR (step 1)

`git mv` of the list above into `apps/web`, then the edits the move forces:

- Root `package.json`: `workspaces`, `overrides`, repo-wide devDependencies (prettier, eslint and their
  plugins, fallow, `tsx`, the OpenSpec CLI), delegating scripts. `apps/web/package.json`: the rest of today's
  `package.json`, with `engines`, `volta` and `repository` (Vercel reads the Node version there).
- Vitest runs per package, from the package's own folder: `npm test --workspace @grnyte/web -- --project
  server`. The web app keeps its `server`, `browser` and `server-serial` projects, and its `cwd` is
  `apps/web`, so `dotenv/config` finds `apps/web/.env` and the tests that resolve paths from `cwd` keep
  working. A root `vitest.config.ts` with one node project, `repo`, runs only the tests that live at the root
  (`deployment/**`, `scripts/issue-sync/**`). Vitest 4.1 does not expand a nested package's own projects, so a
  root config listing `apps/*` would flatten the web app into one project.
- `.env` moves to `apps/web/.env`, after the agent sandbox's read-deny is widened to `**/.env` (today it names
  the root `.env` only). `deployment/secrets.mjs` writes it there. Its readers load that path: Vite and `$env`
  (cwd `apps/web`), `check:prod`, `deployment/announce.ts`, and the DB test helpers that `import
  'dotenv/config'` (`testDb.ts`, `testAccounts.ts`, two server tests). `issues:*` read the Keychain or the
  shell, not `.env`.
- Paths in `ci.yml`, `post-deploy.yml`, `ci/local.sh`, `.fallowrc.jsonc`, both fallow baselines,
  `stryker/vitest.config.ts`, `deployment/announce.ts`, `.prettierignore`, `eslint.config.js`.
- AGENTS.md splits: the root keeps repo-wide rules (worktrees, commits, deploy safety, i18n keys, CONTEXT.md,
  OpenSpec, issues) plus a line to read `apps/web/AGENTS.md` before touching `apps/web`; `apps/web/AGENTS.md`
  takes the web rules. Each folder gets a `CLAUDE.md` with `@AGENTS.md`.
- `src/` paths become `apps/web/src/` in AGENTS.md, CONTEXT.md, README.md, the project skills and active
  OpenSpec changes; archived changes keep theirs.

Remote ids do not change in this PR (build `cwd` is `apps/web`, files keep `src/...`); task 1.10 proves it by
diffing the remote hashes of a build before and after.

Alternatives: keep `.env` at the root with `envDir: '../..'` (smaller, but one file would later mix two apps'
secrets); one root Vitest config listing the web app's three projects inline with `root: 'apps/web'` and a
globalSetup that loads `apps/web/.env` (every `cwd`-relative test path would need rewriting).

### 4. The shared package (step 2)

`packages/shared/`: `package.json` with `exports` subpaths per domain (`./powersync/*`) pointing at raw `.ts`,
`imports` (`#powersync/*`) for its own files, no build step. Its own tsconfig extends the root base, never Kit's
generated one. It imports nothing from `$app`, `$env`, `$lib`, Svelte or Paraglide, and its `package.json`
declares `@powersync/common`.

What moves: `schema.ts`, `localTables.ts`, `rows.ts`, `cardTree.ts`, `sql.ts` and `text.ts`, from
`src/lib/powersync/` to `packages/shared/src/powersync/`. Their only test today, `schema.server.test.ts`, needs
Postgres and `$lib/db`, so it stays in the web app and imports the schema from the package. The package gets its
own unit tests for the pure parts (row helpers, card SQL builders, text helpers), each seen red before the move
lands, so the `shared` project and its Stryker run have something to kill mutants with. Before that, a separate PR moves the `COMMENT` card
node from `commentRows.ts` into `cardTree.ts`: it is the only edge from the SQL to the reaction mapper,
`forms/schemas` and Paraglide. The mappers `eventRows.ts` and `commentRows.ts` stay in the web app.
`@powersync/web` imports in the moved files become `@powersync/common` (forced: the library must not depend on
the web SDK). `generate:powersync` keeps reading `deployment/powersync/sync-config.yaml` and writes into the
package. The PWA imports the moved modules back as `@grnyte/shared/powersync/<module>`.

"Streams" in #1146 means this generated client side: the stream config itself is server config, deployed to the
VPS from `deployment/powersync/`, and stays there.

Alternatives: several small packages (`packages/powersync`, `packages/i18n`: more manifests and Expo version
alignment, no surveyed repo does it); relative imports inside the library (rejected by the user: they break on
every move); a compiled package (a build step for no gain while both consumers transpile TypeScript).

### 5. The folder rule (step 3)

At most 7 modules per folder: a source file with its tests, stories and fixtures is one module, a subfolder is
one. Exempt: `src/routes` (its shape is the URL), generated folders (`paraglide`, `drizzle/`), list-like data
and fixture folders (`db/scripts/migrations`, `entities/event/cases`).

- Group by sub-feature, never by kind of file. Tests stay beside their code. `.server`, `.remote` and `.svelte`
  suffixes stay: the `.server` segment is what marks a module server-only anywhere in Kit 2.
- Every entity folder: `model/` (dto, mapper, permissions, queries, resources), `write/` (writes, mutators,
  mutators.server, queue), then at most 5 sub-feature folders; more nest one level deeper under a named group.
  No loose files at the entity root.
- A component owned by one entity moves into that entity's folder; generic primitives stay in `components/`,
  grouped by role.
- No barrel files: imports name the module (`$lib/entities/region/model/dto`).
- The rule goes into `apps/web/AGENTS.md` (and the library's). No test enforces it: fallow has no such rule.

The target tree is in "Target tree" below. Each area is one PR. An area PR moves everything except
`.remote.ts` files (and their tests), which stay where they are until the remote-move PR.

Alternatives: kind folders (`server/`, `tests/`), against every surveyed source; a cap of 25 (user: too many);
counting every file (3-module folders, 5 to 6 levels deep); the entity core at the entity root (8 modules, over
the cap on its own).

### 6. Remote functions move once

One PR, after every area PR, moves every `.remote.ts` file under `src/lib` that `tree.md` relocates (12 of 15;
the password, identities and reauth ones keep their paths) with its tests into its sub-feature folder. The old
path keeps a shim for one release: a `.remote.ts` file defining the same exports, each passing the same exported
schema constant and server body as the moved file, so the old ids keep answering and tabs loaded before the
deploy never see a 404 (AGENTS.md: removed remotes stay one more release).

- Some remote files are one line per export (`query(body.listFeedback)`), but most of the 12 hold inline bodies
  or schemas: `session.remote.ts` (`signOut`'s body and its `returnPath` schema, the open-redirect guard;
  `signOutDevice`'s schema), `notifications.remote.ts` (`sendTestPush`, about 40 lines), `moderation.remote.ts`,
  `regions.remote.ts` (`acceptRegionInvitation`), `read.remote.ts`, `reports.remote.ts`, `files.remote.ts`,
  `stats.remote.ts` and `events.remote.ts`. Before the move, every inline body and schema of the 12 goes into its
  `.server` or `dto` module (a remote file may export only remote functions), so neither file nor shim holds
  logic and the redirect guard exists once.
- Kit registers a remote file only when Vite loads it (the `transform` hook of `vite-plugin-sveltekit-remote`).
  Once the moved files' importers are repointed, nothing imports the shims, so a server module in the SSR graph
  (`src/hooks.server.ts`) imports each one for its side effect. The follow-up PR deletes those imports with the
  shims.
- Each shim carries a `fallow-ignore-file` naming its removal (the shim is a clone of its moved file).
- Before merging, a build's remote ids are diffed against the previous build's: every old id is still there and
  the 12 new ones are added. A follow-up PR in the next release deletes the shims.

Alternatives: exempting remote files from the reorganisation (leaves loose files at entity roots, against
decision 5); spreading their moves across area PRs (several releases of shims); accepting a release of 404s on
moved calls (breaks AGENTS.md's one-more-release rule); a re-export at the old path (useless: the id hashes the
defining file's path, so a re-export defines nothing there).

### 7. Reads, writes and server calls

Unchanged. Reads stay synced streams or server reads, writes stay mutators through `/api/sync/mutate`,
remote functions stay remote functions; only their files move. No schema change, no backfill.

## Target tree

`tree.md` holds the full target tree, the reasons for its non-obvious groupings, and the table of moved
`.remote.ts` files. Its top two levels:

```text
apps/web/src/lib/
  entities/
    guidebook/    area, block, route, topo, file, merge, attributes/ (geolocation, grade, firstAscensionist)
    logbook/      ascent, favorite
    membership/   region, user, rolePermission
    feed/         event, reaction, notification
    moderation/   moderation, report, feedback
    device/       device ids, device merges and moves: the queue helpers every entity uses
    ref/          displayName, href, subject
  components/     generic primitives, grouped by role; the form framework (today's lib/forms)
  map/
  sync/           PowerSync client, server reads, the write path
  auth/
  ui/             state, i18n, assets: what the UI layer runs on
  infra/          db, email, hooks, logging, remote guards, image and video providers
```

`guidebook` is a CONTEXT.md headword. `logbook` (a climber's own record: ascents and saved routes), `feed` (what
the app tells people about activity in their region: events, reactions and the notifications they cause) and `membership` (who belongs to which region and what
they may do) become headwords in the move PR. Not `community`, which CONTEXT.md defines as the people in a
region, and not `client`, which it defines as the whole PWA. `infra` names plumbing no domain owns. Not `server/`: in Kit 2 `$lib/server` turns everything under it server-only, and logging and images have
client parts. An area PR follows `tree.md`; one that finds a better leaf within decision 5 updates `tree.md` in
the same PR, so the file always matches the code.

## Test-first seams

The change moves files and changes no behaviour, so most PRs rest on the existing suite, an unchanged test
count, typecheck and the remote id diff. New tests go only where a move could lose something silently, each seen
red before it counts:

- The remote id script (1.10): reports a changed id on a scratch branch that moves one remote file. Without it,
  "ids identical" in every area PR could be vacuous.
- `@grnyte/shared`'s exports (3.2): row helpers, card SQL builders, `text.ts`. Catches logic lost in the move and
  gives Stryker tests to kill mutants; the schema against Postgres stays in the web app's test.
- `signOut` (5.1): refuses another origin's `redirectTo`, answers a same-origin path with a 303.
- `sendTestPush` (5.1): another user's endpoint answers `delivered: false` and sends nothing.
- An old remote id on a preview build (5.3): answers with the shim imported, 404s without the import.

Group 2 (the `COMMENT` detach) and group 4 (the area moves) add no tests: the existing tests, typecheck, the id
diff and the drives at both widths cover them.

The subtraction pass found only stale config to delete before repointing (task 1.4): the Zero-era twin globs in
`.fallowrc.jsonc` and other package managers' lockfiles in `.prettierignore`. The ZQL schema stays (the server
still uses Zero's query library); renaming `zeroShapes` is not a removal and stays out of scope.

## Risks / Trade-offs

- [In-flight branches conflict with the move] → the move PR changes no content, so rename detection carries
  rebases; announce the merge and rebase open branches right after.
- [Vercel Root Directory flips for every branch at once] → flip when the move merges to `develop`; a pre-move
  hotfix to `main` after the flip fails to build until the setting is flipped back for that deploy.
- [Remote-move release breaks loaded tabs] → shims at the old paths keep the old ids for one release.
- [A shim drifts from the moved file, or validates less] → both pass the same exported schema and server body;
  the shim holds no logic, and code review compares each shim with its moved file line by line.
- [Metro may not resolve `#` imports inside a workspace package] → #1147 smoke-tests before its first library
  import; the fallback is tsconfig `paths` in the library, which Vite then needs resolved too.
- [Deep trees make imports long] → most imports are absolute (`$lib/...`, `#...`) and rewrite mechanically. The
  relative ones (db scripts run by `tsx`, which cannot resolve `$lib`; tests importing route modules) are caught
  by typecheck, and each group 4 PR runs every moved `tsx` script once.
- [A move PR breaks a config silently] → configs keyed on paths (`SERIAL_TESTS`, `NODE_ENVIRONMENT_TESTS`, eslint
  path blocks, fallow entries, Stryker globs) are repointed by the PR that moves the path, and that PR greps
  every config and AGENTS.md for its old paths.
- [Worktrees carry their own `.env`] → each worktree's `.env` moves to `apps/web/.env` once; `secrets:pull`
  writes the new path.
- [`npm ci` in a sandboxed worktree fails on packages that ship `.idea`/`.vscode` folders] → clone
  `node_modules` from the main checkout, as for every worktree today.

## Migration Plan

1. Merge the move PR to `develop`; flip the Vercel project's Root Directory to `apps/web` right after; rebase
   open branches; every worktree moves its `.env` to `apps/web/.env`.
2. Merge the `COMMENT` PR, then the shared-package PR.
3. Merge the area PRs in any order.
4. Merge the PR that extracts every inline remote body and schema (task 5.1), then the remote-move PR with its shims; one release
   later, merge the PR that deletes them.

Rollback: each PR reverts on its own. Reverting the move PR also needs the Root Directory set back to the repo
root.
