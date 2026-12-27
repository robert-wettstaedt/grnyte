# Tasks

Each numbered group is one pull request, merged in order, except group 5 (5.1, then 5.2 with 5.3, then 5.4 with 5.5 and 5.6 one release later, since the shims keep the old folders until then); group 4's areas merge in any order. A move check
means: `git diff --find-renames=40% --summary <base>` lists every moved file as a rename and no file as a delete
plus an add, and `git log --follow` on three sampled moved files shows their history before the move.

- Apply note: a file of a few lines whose imports change may still fall below 40%; list each such file in the PR
  description rather than lowering the threshold further.

## 1. Move the PWA into apps/web

- [x] 1.1 `git mv` `src/`, `static/`, `e2e/`, `drizzle/`, `drizzle.config.ts`, `stryker/`, `memlab/`, `.storybook/`, `tsconfig.json`, `scripts/generate-powersync-schema.ts`, `scripts/powersync/`, `scripts/measure-comment-latency.ts`, the vite, svelte, playwright and pwa-assets configs, `svelte.config.test.ts`, `vitest-global-setup.ts`, `vitest-setup.js`, `vercel.json` and `.env.example` into `apps/web/`, in a commit that changes no content. Verify with the move check.
- [x] 1.2 Split `package.json`: the root keeps `workspaces` (`apps/*`, `packages/*`), `overrides`, the repo-wide devDependencies (prettier, eslint and their plugins, fallow, `tsx`, the OpenSpec CLI) and scripts that delegate to `@grnyte/web`; `apps/web/package.json` takes the rest as `@grnyte/web`, with `engines`, `volta` and `repository`. Create a root `tsconfig.base.json` with the compiler options shared across packages; `apps/web/tsconfig.json` extends Kit's generated config and the base, as an `extends` array. Verify one root lockfile, `npm ls cookie sharp postcss-selector-parser tinypool` prints the same versions as before, and `npm run build` and `npm run check` succeed from the root and from `apps/web`.
- [x] 1.3 Vitest per package: the web app keeps its `server`, `browser` and `server-serial` projects and runs from `apps/web`; a new root `vitest.config.ts` has one node project, `repo`, for the tests that stay at the root (`deployment/**/*.test.*`, `scripts/issue-sync/**/*.test.ts`); root `npm test` runs every workspace's tests and `repo` (`vitest run`, never watch mode). Update AGENTS.md's hand-back sweep to run vitest from `apps/web`. Verify the web app's `server`, `browser` and `server-serial` plus `repo` run the same total test count as all projects before the move.
- [x] 1.4 Subtract first, then point the paths that reach into the app at `apps/web`. Delete before repointing: the `.fallowrc.jsonc` entry globs for the Zero-era twins (`src/**/*.powersync.ts`, `src/**/*.powersync.svelte.ts`, `src/lib/powersync/twins.ts`; no such file exists) and the `.prettierignore` lines for `pnpm-lock.yaml`, `yarn.lock`, `bun.lock` and `bun.lockb` (npm only). Then repoint: `ci.yml`, `post-deploy.yml`, `ci/local.sh`, `.fallowrc.jsonc` and both fallow baselines, `stryker/vitest.config.ts`, `deployment/announce.ts`, `.prettierignore`, `eslint.config.js`, `.gitignore`, the `generate:*` and `machine-translate` scripts, the Paraglide `project` path, `src/lib/email/generate.ts`'s output and the local GoTrue template server in `deployment/README.md`, `brand/capture/*.sh` and `brand/stickers/mark.mjs`. Verify `npm run lint`, `lint:unused`, `lint:duplication`, `lint:health` and `npm run generate` (no diff) pass, `ci/local.sh up` then `ci/local.sh test` on one server test passes, and `git status` stays clean after a failing e2e run.
  - Apply note: `.gitignore`'s root-anchored `/test-results/`, `/playwright-report/`, `/blob-report/`, `/playwright/.cache/` and `/reports/` must cover `apps/web/`, or e2e traces holding session cookies and `E2E_PASSWORD` show up as untracked; `!src/lib/components/Icon/` must follow the folder (eslint reads `.gitignore`).
  - Apply note: `src/lib/powersync/evaluate.server.ts` reads `deployment/powersync/sync-config.yaml` from `cwd` when it loads, so every test and the generator that import it fail on import from `apps/web`; it, `streams.server.test.ts` and the test importing `deployment/authConfig` resolve the repo root from their own directory.
- [x] 1.5 [you] Widen the agent sandbox's and auto mode's read-deny from `.env` to `**/.env` before any `.env` moves. Verify a sandboxed read of `apps/web/.env` is refused.
- [x] 1.6 Move `.env` to `apps/web/.env`: `deployment/secrets.mjs` writes there, and the readers that run from the root load that path (`check:prod`, `deployment/announce.ts`); the DB test helpers importing `dotenv/config` find it through Vitest's `cwd` (1.3). Update AGENTS.md's note on what the sandbox can read. Verify `npm run secrets:pull:dev` writes `apps/web/.env`, `check:prod` reads it, and a DB server test passes.
- [x] 1.7 Split AGENTS.md: the root keeps repo-wide rules and a line to read `apps/web/AGENTS.md` before touching `apps/web`; `apps/web/AGENTS.md` takes the web rules; `apps/web/CLAUDE.md` holds `@AGENTS.md`. Verify every rule of today's AGENTS.md appears in exactly one of the two files.
- [x] 1.8 Add CONTEXT.md headwords for **logbook** (a climber's own record: ascents and saved routes), **feed** (what the app tells people about activity in their region: events, the reactions on them and the notifications they cause; not the PowerSync `feed` stream, which syncs the feed window) and **membership** (who belongs to which region and what they may do). Verify each is a headword placed beside the related headwords, uses no other headword (`stream`, `group`) in another sense, and has no em-dash.
- [x] 1.9 Rewrite `src/` paths to `apps/web/src/` in AGENTS.md, CONTEXT.md, README.md, `.claude/skills/`, `.agents/skills/` and active OpenSpec changes; archived changes stay. Verify a grep for `` `src/lib `` and `src/routes` outside `openspec/changes/archive/` and `apps/web/` finds only intended hits.
- [x] 1.10 Prove the remote ids hold: build before and after the move and diff the `<hash>/<name>` ids of every remote function. See the script red first: on a scratch branch that moves one `.remote.ts` file, it must report that file's ids as changed. Verify the two lists are identical. Keep the script: every group 4 PR runs it.
- [x] 1.11 Run the e2e suite from `apps/web` against the local stack, and drive the app at 375x667 and 1280x800 (explore, a block, logging an ascent). Verify both pass with no console errors.
- [x] 1.12 [you] When the PR merges: set the Vercel project's Root Directory to `apps/web` with "include source files outside the Root Directory" on, rebase open branches, and move each worktree's `.env` to `apps/web/.env`. Verify the first `develop` preview after the merge builds, serves, and runs on Node 24.

## 2. Detach the comment card node from its mapper

- [x] 2.1 Move the `COMMENT` card node from `commentRows.ts` into `cardTree.ts`; `commentRows.ts` and `sql.ts` import it from there. Verify the comment and thread tests pass and an import-closure check of `sql.ts` reaches no Paraglide, mapper or `forms` module.

## 3. Create the shared package

- [x] 3.1 Create `packages/shared` as `@grnyte/shared`: `package.json` (private, `exports` `./powersync/*` to raw `.ts`, `imports` `#powersync/*`, dependency `@powersync/common`), a tsconfig extending `tsconfig.base.json`, a vitest project named `shared` that root `npm test` and `ci.yml` run, `AGENTS.md` (framework-free, no `$app`/`$env`/`$lib`/Svelte/Paraglide, `#` imports, the 7-module rule) and `CLAUDE.md`. Verify `tsc -p packages/shared` passes.
- [x] 3.2 Write unit tests for the pure parts of the six modules (row helpers in `rows.ts`, the card SQL builders in `cardTree.ts`, `text.ts`) where they stand today, and see each red by breaking the code it covers once. Verify they pass and each was seen red.
- [x] 3.3 `git mv` `schema.ts`, `localTables.ts`, `rows.ts`, `cardTree.ts`, `sql.ts`, `text.ts` and the 3.2 tests into `packages/shared/src/powersync/`, changing only import lines: `@powersync/web` to `@powersync/common`, relative imports to `#powersync/*`; the PWA, including `schema.server.test.ts` (which stays: it needs Postgres), imports them as `@grnyte/shared/powersync/<module>`. Verify the move check, the `shared` project passes, `npm run check` passes for the web app, and the library imports nothing outside `@powersync/common`.
- [x] 3.4 Point `generate:powersync` at `packages/shared/src/powersync/schema.ts`, still reading `deployment/powersync/sync-config.yaml`. Verify `npm run generate:powersync` leaves no diff.
  - Apply note: the generator's template emits `from '@powersync/web'` and hard-codes `../src/lib/...` inputs and the output path; all three change.
- [x] 3.5 Add a Stryker config for `packages/shared` and run it over `src/powersync/`. Verify it reports a mutation score and the PR lists its survivors.
- [x] 3.6 Update `tree.md`: the schema files now live in the package and the `COMMENT` edge is gone. Verify `tree.md` names no `src/lib/powersync` schema file.
- [x] 3.7 Run the e2e suite from `apps/web` and drive offline reads and a queued ascent at 375x667 and 1280x800. Verify both pass and the PowerSync service log shows the client connected.

## 4. Reorganise apps/web/src/lib by area

Each task is one PR that moves one area to its place in `tree.md`, changing only the import lines the moves
force. `.remote.ts` files and their tests stay where they are until group 5. Each PR:

- repoints every config and doc path it moves (`vite.config.ts` `SERIAL_TESTS` and `NODE_ENVIRONMENT_TESTS`,
  `eslint.config.js` path blocks, `.fallowrc.jsonc` and baselines, Stryker globs, `.prettierignore`,
  `drizzle.config.ts`, `generate:*`, `deployment/announce.ts`, AGENTS.md), and a grep for its old paths across
  them finds none;
- verifies with the move check; the remote id script from 1.10 (ids identical); typecheck, which also catches the
  relative imports of `tsx` scripts and route-importing tests; one run of each moved `tsx` script; the sweep over
  its paths (prettier, eslint, the matching vitest project, `lint:duplication`, `lint:unused`, `lint:health`); a
  cap count of its folders (none over 7 modules); `tree.md` updated where the PR differs from it.

- [x] 4.1 Add the 7-module rule to `apps/web/AGENTS.md`, rewrite AGENTS.md's entity-template line and the scaffold-entity skill for `entities/<domain>/<name>/{model,write}`, and create the top level of `src/lib` (`entities`, `components`, `map`, `sync`, `auth`, `ui`, `infra`) by moving today's top folders into it without regrouping their insides, leaving every `.remote.ts` file in place. Verify the group checks and the build.
- [x] 4.2 `entities/guidebook/` (area, block, route, topo, file, merge, attributes) with the components each owns (Topo, Media, MediaDropZone, NotUploadedBadge, GradeDonut, GradeHistogram, GuidebookPicker). Also drive a block page, the topo viewer and the move sheet at 375x667 and 1280x800.
- [x] 4.3 `entities/logbook/` (ascent, favorite). Also drive logging and editing an ascent at 375x667 and 1280x800.
- [x] 4.4 `entities/membership/` (region, user, rolePermission) with Profile and ContributionCalendar. Also drive the profile and region settings at 375x667 and 1280x800.
- [x] 4.5 `entities/feed/` (event, reaction, notification) with EventFeed, Reactions and PushSetup. Also drive the feed and a comment thread at 375x667 and 1280x800.
- [x] 4.6 `entities/moderation/` (moderation, report, feedback), `entities/device/` and `entities/ref/`.
- [x] 4.7 `components/`: the generic primitives grouped by role, and today's `lib/forms` under it. Also drive an edit form at 375x667 and 1280x800.
- [x] 4.8 `sync/` (the PowerSync client folders, server reads, the write path) and `map/`. Also drive the explore map at 375x667 and 1280x800.
- [x] 4.9 `auth/`, `ui/` (state, i18n, assets) and `infra/` (db, email, hooks, logging, remote guards, images, videos). Verify `npm run generate` and `npm run migrate -- --help` (or a dry run) work from the new paths and a sign-in drive works.
  - Apply note: `auth/index.ts` is a module about 100 files import as `$lib/auth`; its move rewrites them all in this PR.
  - Apply note: the gates, contract and tenancy tests find files from `cwd` (`remoteFiles('src')`, `v1.contract.test.ts`, the sync-config readers). Resolve them from the test file's directory; `v1.contract.json` moves with its test, or the first run fails and writes a fresh baseline at the old path that the second run passes against.

## 5. Move the remote functions

- [x] 5.1 Its own PR before the move: move every inline body and schema of the 12 remote files `tree.md` relocates (design 6 lists them, `signOut`'s `returnPath` guard among them) into the file's `.server` or `dto` module, so each remote file is one line per export passing an exported schema and server body. Each new wrapper sits in the module that defines the body it calls (`stats.server.ts`, `regions.server.ts`), under a name of its own: `listAllRegions` and `regionStats` are also called by `/api/app/v1` routes. First write the remote tests the extraction must keep green, each seen red by removing the guard once: `signOut` refuses `redirectTo` of `//evil.example` and `https://evil.example` and answers a same-origin path with a 303 (red without the `isSameOriginPath` refine); `sendTestPush` with another user's endpoint answers `delivered: false` and sends nothing (red without the `userFk` filter). Verify the remote id list is unchanged, those tests, the server and remote tests of the 12 files and `gates.test.ts` pass with no new `NO_GATE` entry, `listAllRegions` stays in `gates.test.ts`'s live-session scope, and `grep -F -e '=>' -e 'z.'` over the 12 files finds nothing.
  - Apply note: `push_subscriptions` row-level security already hides another user's row, so the `userFk` filter is a second guard and its removal alone leaves the test green. The test was seen red with both removed (the filter and the RLS handle). `sendTestPush` sits in `push/testPush.server.ts`, not `push.server.ts`: there it closed an import cycle through `authed.server` and the admin alerts.
- [x] 5.2 `git mv` the 12 `.remote.ts` files `tree.md` relocates, with their tests, changing only import lines and the keys of `gates.test.ts` (`NO_GATE`, `PRE_SESSION`). Verify the move check and `gates.test.ts` passes.
- [x] 5.3 In a second commit of the same PR, recreate each of the 12 old paths as a shim: the same exports, each passing the same exported schema and server body as the moved file, with a `fallow-ignore-file` naming the release that deletes it; `src/hooks.server.ts` imports each shim for its side effect, since Kit registers only remote files Vite loads; `gates.test.ts` keeps the old keys beside the new. Verify, with the 1.10 script, that the build's remote id list holds every id of the previous build plus the 12 files' new ids, a call to one old id answers on a preview build (seen red first: with that shim's `hooks.server.ts` import removed, the same call gets a 404), `gates.test.ts` passes, and `lint:duplication` and `lint:unused` pass.
  - Apply note: code review compares each shim with its moved file line by line: a shim with a looser schema would accept unvalidated input for a release with every check green.
  - Apply note: 11 shims, not 12. `mergePreview` is imported only by tests, so no build registers it: its id is in neither the previous build's list nor this one's, and no open tab can hold it. Each shim, less its header, matches its file at the 5.1 commit line for line once formatted.
- [x] 5.4 A follow-up PR, merged one release after 5.3 deploys, deletes the 12 shims, their imports in `src/hooks.server.ts` and their `gates.test.ts` keys. Verify the id list loses exactly the old ids and `gates.test.ts` passes.
- [x] 5.5 Count every folder under `apps/web/src/lib` and `packages/shared/src`. Verify none holds more than 7 modules outside the exemptions, and `tree.md` matches the code.
- [x] 5.6 Run the full verification sweep over the change: prettier, eslint, every vitest project, typecheck, `lint:duplication`, `lint:unused`, `lint:health`, the e2e suite from `apps/web`, and a drive at 375x667 and 1280x800 of explore, a block, an ascent, the feed and settings. Verify all pass.

## 6. Clean up after the review

One PR, one commit per task, stacked on 5.3.

- [x] 6.1 Apply the review loop's fixes: cross-folder imports three or more levels up use `$lib/...` in every file that already imports `$lib` at runtime (`tsx` scripts keep relative ones), stale paths in comments and the social card, and the 5.1 wrappers' inputs typed from their schemas. Verify typecheck, the browser project and the touched server tests.
- [x] 6.2 Delete `deployment/announce.ts` (both v2 mails went out) and `.github/copilot-instructions.md` (nobody uses Copilot; its rules live in `AGENTS.md` and the `add-i18n-keys` skill), with every reference. `deployment/env.ts` stays for `check:prod`. The root drops `postgres` and `resend`, which only the script used. Verify a grep outside `openspec/` finds neither name.
- [x] 6.3 Drop the root scripts that only forward to `@grnyte/web`; the root keeps lint, format, `issues:*`, `secrets:*`, `check:prod`, `machine-translate` and the `test` and `check` fan-outs. Repoint every reference to `npm run <script> -w @grnyte/web` (CI, workflows, editor config, `AGENTS.md`, skills, READMEs, comments); `apps/web/AGENTS.md` keeps the plain names. Fix the two references to scripts that exist nowhere (`generate:emails`, `build:profile`), and what the move broke beside them: `stryker/server.sh` read `ci/*.sql` from the wrong folder, and the README linked the old `.env.example`. Verify a check that every `npm run <name>` in a tracked file names a script that exists where it runs, then `npm test`, `npm run check`, lint and a web build through the new names.

## Discovered

- [x] `apps/web/src/lib/sync/zql-schema.gen.ts` is stale on `develop`: `npm run generate:zql` moves `areas.uuid` (and two more `uuid` columns) before `walkingPaths`, with a new signature. Same output from the pre-move tree, so not caused by the move; regenerate in its own PR. Current again since #1399: regenerating changes nothing.
- [later] #1638 `npm run lint` fails on `develop` before the move: prettier flags 58 files under `openspec/` (archived and active changes, specs). CI runs only the `lint:*` scripts, so nothing catches it; format them in their own PR.
- [later] #1590 `syncFlags.server.test.ts` "none over 0.8 s" is timing-bound and failed once at 807 ms under load, then passed on rerun.
- [later] #1639 `scroll-restoration.spec.ts` "going back restores where the reader was" failed once on a cold dev server (the route screen had not grown past the viewport yet), then passed on rerun.
- [later] #1640 Deleting an ascent from the route's ascents list logs Svelte's `derived_inert` warning five times ("Reading a derived belonging to a now-destroyed effect"). Seen on the 1.11 drive; no component changed in this group.
- [x] `reports.remote.test.ts`, `report.server.test.ts`, `retention.server.test.ts`, `removal.server.test.ts`, `delete.server.test.ts` and the serial `readSlots.remote.test.ts` time out on the shared dev stack (pooler sessions in `ClientRead`). On a throwaway Postgres with the CI recipe they pass, at 5.3 twice and at 4.9: the shared stack's pooler, not the moves.
- [later] #1641 `merge.remote.ts`'s `mergePreview` ("kept one release" for tabs from before the device-side merge sheet) has no importer outside its tests, so no build registers it and it answers nobody. Delete it with its test.
- [x] `feed.server.test.ts` fails 2 of 5 on the shared dev DB (its device fixture collides with rows already there). On a throwaway Postgres it passes 5 of 5 at 5.3 and at 4.9.
- [later] #1642 `rows.ts`'s `ms` cuts microsecond fractions for engines that refuse them, but Node parses them, so no Node test sees the cut; a Stryker survivor until a browser-engine test covers it.

## Workflow follow-up

- Release 5.2 and 5.3 together; 5.4 waits one release.
- #1261, #1262, #1263 and #1300 start after group 3 (`add-native-app`).
- Close #1146 when groups 1 to 6 have merged; archive the change.
