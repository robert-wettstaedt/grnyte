# Tasks

PR 1 is groups 1 to 8. PR 2 is group 9. Group 10 runs outside git.

Test seams (agreed; new or re-pointed tests go only here, red first, one slice at a time). Everything else is guarded by the existing suites going red when a shared piece is wrongly removed.

- S1: the start-up step that deletes Zero's IndexedDB, called directly over a fake IndexedDB (1.1, 1.2).
- S2: `handleSyncMutate(request, { registry })`, request in, response out, observed through the next read (3.2, 3.3, 4.1).
- S3: the built `build/client` of the sentinel build (2.2, 2.5).
- S4: the version name `svelte.config.js` exports (2.3).
- S5: both `readQuery` endpoints, called by their remote ids (5.4).
- S6: zero-cache booting in `zero-perf`, a one-off integration check (5.3).

## 1. Pin the Zero IndexedDB cleanup while the library is still whole

- [x] 1.1 Add the start-up step in `src/lib/state/pwa/` that reads `replicache-dbs-v0`, deletes each listed database and the registry, and sets a `localStorage` marker on success; comment the removal date 2027-05-16. Verify with a browser-project test over a fake IndexedDB in which Zero's `dropAllDatabases` and the new step leave the same empty state, and a second case where a blocked delete leaves the marker unset; see the first test red by misspelling the registry name, then revert
- [x] 1.2 Call the step once from app start without awaiting it on the start path, and replace `dropAllDatabases()` in `wipe.ts` with an awaited call of the same step. Verify `wipe.test.ts` passes and `git grep dropAllDatabases src` lists only the pinning test
  - Apply note: a blocked `indexedDB.deleteDatabase` stays pending, so the step settles on `blocked` rather than waiting; `wipe.ts` already caps the whole wipe at `WIPE_CAP_MS` (P33).
  - Apply note: `wipe.test.ts:2,14,37,48` mocks `dropAllDatabases` and asserts one call; re-point those to the new step (P22). Awaiting it in `wipe.ts` keeps a shared device from holding the previous account's Zero copy after a blocked start-up delete (P7).

## 2. One engine: merge the twins and drop the switch

- [x] 2.1 For each of the 23 pairs in `src/lib/powersync/twins.ts`, move the twin over its base file and its test over the base test; delete the Zero originals. Verify `git grep -l "\.powersync\." src` lists no twin import and every base test file passes in its vitest project
  - Apply note: `src/lib/powersync/parity.test.ts:3-17` imports the twins by their `.powersync` paths; re-point or delete it with the pairs (P21).
- [x] 2.2 Delete `twins.ts`, `twins.test.ts`, `vite.sync-engine.test.ts`, and `syncEngine`, `zeroGuard`, `zeroClientGuard`, `twinResolver` from `vite.sync-engine.ts`. In `vite.config.ts` keep the PowerSync side of every `POWERSYNC` branch (`:169`, `:171`, `:191`, `:398`: `optimizeDeps`, the plugins, the wasm precache globs, `worker.format`). Verify `build/client` with `PUBLIC_SYNC_ENGINE` unset holds the same file list, including the SQLite wasm precache entries, as a build of the snapshot with `PUBLIC_SYNC_ENGINE=powersync`; that a build with `PUBLIC_SYNC_ENGINE=zero` matches it; and, for the spec's "Built output", that a build with `PUBLIC_ZERO_URL=https://zero-sentinel.invalid` leaves `grep -rl "zero-sentinel.invalid" build/client` empty (`build/` is untracked, so `git grep` cannot see it); see that grep hit once on a build of the snapshot with `PUBLIC_SYNC_ENGINE` unset (the Zero build; a `powersync` build of the snapshot already leaves `z.svelte.ts` out)
  - Apply note: stale `src/lib/zero/...` entries sit in `NODE_ENVIRONMENT_TESTS` (`vite.config.ts:23,27`) and in path strings at `:25,34-35`, which the `$lib/zero/` rewrite in 5.1 does not reach; keep each moved test in the project it runs in today (P15, P17).
- [x] 2.3 Make `svelte.config.js`'s version name the commit SHA alone. Verify `svelte.config.test.ts` (which asserts `abc123-powersync` and `abc123-zero` today, `:16-22`) is updated to the SHA alone and passes, and the built `_app/version.json` holds the SHA with no suffix
- [x] 2.4 Remove the Zero-only branches in shared state, hooks and components: `ZERO_API_PREFIX` in `src/lib/hooks/auth.server.ts`, `rate-limit.server.ts` and `src/hooks.server.test.ts`; the Zero branch of `state/engine.ts` and its Zero connection handling in `online.svelte.ts` and `StatusBar/statusBar.ts`; then whatever the typecheck flags in `global.svelte.ts`, `wanted.svelte.ts`, `QueryState`, `OfflineNotice`, `forms/`. Verify `git grep -n -E "ZERO_API_PREFIX|PUBLIC_ZERO_URL" src` is empty (it lists five files today) and the browser and server projects pass for those paths
  - Apply note: two of the five files that grep lists today are `z.svelte.ts` and its test, which 3.1 deletes; run the check after 3.1. "The Zero branch of `state/engine.ts`" is gone once 2.1 moves the twin over it (P28).

- [x] 2.5 Move `powerSyncJspi` into `vite.config.ts` and delete `vite.sync-engine.ts`, which names a switch that is gone. Verify `git ls-files "vite.sync-engine*"` is empty and 2.2's `build/client` file list is unchanged (S3)

## 3. Delete the Zero client and its routes

- [x] 3.1 Move `isDefinitiveRefusal` (and anything else `checkSession.ts` imports) from `authRecovery.ts` into `checkSession.ts` with its test cases (`authRecovery.test.ts:178-183`), then delete `z.svelte.ts`, the rest of `authRecovery.ts`, `waitForRow.ts` and their tests, and `zero-svelte` from `package.json`. In `guidebook.ts` delete only the Zero-only exports (`guidebookReads`, `guidebookReadRegistrations`) once nothing neutral imports them; `guidebookQueryDefs` stays and moves in 5.1. Verify `npm ci` and `npm run build` succeed, `git grep -n "zero-svelte" -- src package.json` is empty, and `tenancy.test.ts` still runs its foreign-region test over the `guidebook*` queries
  - Apply note: `src/lib/entities/route/similarMatches.svelte.test.ts:29` mocks `$lib/zero/z.svelte`; drop the mock (P21). `src/lib/zero/composite.test.ts:3` imports `guidebookReads` and `guidebookReadRegistrations`; it goes with them, and it is the test that imports `coverage.ts` (P31).
- [x] 3.2 Port from `server/mutate.server.test.ts` to `syncMutate.server.test.ts`, through its `registry` option, every case that tests shared code: the revoked-session 401 (`:131`), the failed-read 5xx (`:139`), `app_writer` with the caller's claims (`:179`), generic answers to unexpected errors (`:262`), the fingerprint and duplicate-name cases (`:293-310`), `asCaller` refused where `asPrivileged` commits and rolls back with its write (`:345-388`), afterCommit only after commit (`:384`), and the server registry check (`:392-410`); from `mutateAuth.server.test.ts:23-25`, the `unavailable` (JWKS outage), expired and invalid cases answering 401, which the PowerSync queue holds and resends (`powersync/queue.ts`, `HOLD`). Leave out only the Zero bookkeeping cases (`:199`, `:218`, `:243`, client advancing). See each ported case red once by breaking the guard it covers. Verify the server project passes
  - Apply note: the spec's "Forged token on a new connection" for the sync service rests only on `deployment/powersync/service.yaml:29-30`; check it once against the local PowerSync service with a token signed by a foreign key, and record the result in the PR (P29).
  - Apply note: the region refusal in `:164` is already covered by `src/lib/entities/favorite/mutators.server.test.ts:50`; name it in the PR rather than porting (P30).
- [x] 3.3 Move `dbProvider` and `mutationCaller` out of `server/mutate.server.ts` unchanged (into `syncMutate.server.ts` or a sibling) and re-point `syncMutate.server.ts` and `read.server.ts`; then delete `handleMutate` with the rest of `mutate.server.ts`, `mutate.server.test.ts`, `mutateAuth.server.test.ts` and `src/routes/api/zero/**`. Re-point `src/lib/auth/methods/unlink.gotrue.server.test.ts:6` from `handleMutate` to `handleSyncMutate`, keeping its 401 check. Verify the server project passes and `curl -s -o /dev/null -w '%{http_code}' -X POST localhost:3000/api/zero/mutate` answers 404 on the dev server
  - Apply note: `testHarness.ts:24,225` imports `handleMutate` until 4.1; do 4.1 before or with this task (P32).
- [x] 3.4 Delete `coverage.ts` if only tests import it. `offline.ts` and `deleting.svelte.ts` are neutral (imported by `resource.svelte.ts`, `QueryState`, the entity `writes.ts`, the region delete page) and move in 5.1. Verify `npm run lint:unused` reports nothing under `src/lib/zero/`
- [x] 3.5 Remove the `ttl` option from `createResource` (`resource.svelte.ts:224-252`), `ttlSource` (a no-op on PowerSync, `source.powersync.svelte.ts:250`) and the `ttl:` arguments in `EntitySearch/search.svelte.ts`, `route/resources.svelte.ts`, `route/similarMatches.svelte.ts`, `map/explore/exploreData.svelte.ts`; in `powersync/threads.ts` only if its `ttl` is the same option. Verify `git grep -n "ttlSource\|TTL" src` is empty and typecheck plus the affected browser tests pass
- [x] 3.6 Remove `syncCaughtUp` (always true on PowerSync, `source.powersync.svelte.ts:247`) and collapse its branches in `entities/event/feed.svelte.ts` and `routes/(app)/notifications/+page.svelte`. Verify `git grep -n syncCaughtUp src` is empty and the feed and `notifications/page.svelte.test.ts` suites pass
- [x] 3.7 Remove Zero's ping tightening: `setPingTightenHandler`, `shouldTightenPing`, `tightenPingHandler` and its call (`online.svelte.ts:57,172-192,322-323`), with their test cases. Verify `git grep -n -E "TightenPing|tightenPing" src` is empty and the `online` and `offlineRules` suites pass
- [x] 3.8 Make `ConnectionName` a local `'connected' | 'connecting'` type (what `powersync/db.svelte.ts:523` reports), and drop `isTerminal`, the `connectionVerdict` branches and the comments for states PowerSync never reports (terminal, `needs-auth`, the hidden-tab disconnect). Verify `git grep -n -E "ConnectionState|isTerminal|needs-auth" src` is empty and the `online`, `onlineHold`, `offlineRules` and `StatusBar` suites pass
- [x] 3.9 Zero's offline keep policy, verify first: read whether `resolveKept` (`resource.svelte.ts:157,281`) ever answers a PowerSync server read offline, and record the result in the PR. If only Zero's preloads used it, delete `KEPT`, `FIELD_STAGES`, `EXCLUDED`, `offlinePolicyOf`, `resolvePolicy`, `resolveKept` and `offline.drift.test.ts`, keeping what `queries.ts` or `tenancy.test.ts` still read. If it does answer one, stop and raise it: removing it would change the server-reads behaviour. Verify the `resource.svelte.test.ts` phase tables pass, changed only where they assert the removed policy, and `npm run lint:unused` reports nothing in `offline.ts`

## 4. Mutator tests through the write route

- [x] 4.1 Make `testHarness.ts` push every write through `handleSyncMutate`; drop the Zero branch, `MUTATE_ROUTE` and the `zero_0` cleanup. Verify `git grep -n -E "MUTATE_ROUTE|api/zero|zero_0" src/lib/remote` is empty (reword the `/api/zero/get-queries` gate description in `gates.test.ts:265` with the route's removal) and `npx vitest run --project server src/lib/entities src/lib/remote` passes on `ci/local.sh`
- [x] 4.2 See the harness red once: remove one `requireRow` gate from a handler, run its suite, confirm a refusal test fails, revert. Record the handler and the failing test in the PR description
- [x] 4.3 Remove `zero_0` from `ci/shim.sql`, and the `write-route` and `build-powersync` jobs and `PUBLIC_ZERO_URL` from `.github/workflows/ci.yml`. Verify `git grep -n -E "zero_0|MUTATE_ROUTE|PUBLIC_SYNC_ENGINE|PUBLIC_ZERO_URL" ci/shim.sql .github/workflows/ci.yml` is empty, and `ci/local.sh up` plus the server project pass on a fresh throwaway database

## 5. Move the neutral modules to `src/lib/sync/` and keep zero-cache deployable

- [x] 5.1 Move every remaining `src/lib/zero/` module to `src/lib/sync/` (server ones to `src/lib/sync/server/`) and rewrite `$lib/zero/` imports, in one commit with no other edit. Verify `git diff -M --stat HEAD~1` shows renames and import-line edits only, and typecheck passes
  - Apply note: non-import paths the rewrite misses: `vite.config.ts:25,34-35`, `eslint.config.js:168`, `tsconfig.json:5`, `.fallowrc.jsonc:14-18,49-50` (twins as entry points, twins skipped in duplicate detection), and the fallow baselines keyed on `src/lib/zero/*` (`.fallow-dupes-baseline.json:21,44`, `.fallow-health-baseline.json:521`). Re-key moved entries to their new path; a finding that is new only because the twin skip went away gets a `fallow-ignore` with a reason, never a baseline entry (P15).
- [x] 5.2 Rename `generate:zero` to `generate:zql`, writing `src/lib/sync/zql-schema.gen.ts`; rename `zero-schema.ts` to `zql-schema.ts`; update `generate` and `.prettierignore`. Verify `npm run generate` leaves `git status` clean apart from the renames
- [x] 5.3 Point `deployment/docker-compose.zero.yml`'s two schema bind mounts (`:68-69`) at the moved files: `zql-schema.ts` at `/opt/app/zero-schema.ts` (the `ZERO_SCHEMA_PATH`), `zql-schema.gen.ts` at `/opt/app/zql-schema.gen.ts` (the name `zql-schema.ts` imports). Point `deploy-zero.yml`'s path trigger (`:12`) at `src/lib/sync/**`. Do the same for the `zero-perf` service in `docker-compose.yml`. Verify by booting `zero-perf` (which mirrors the production mounts; `dev:zero` does not use them) on the local stack: the container is still running after boot, `:4848` answers, and its log holds no `ERR_MODULE_NOT_FOUND`; see it fail once with the gen file mounted under its old name
  - Apply note: `zero-perf` needs `--profile perf` and the dev `cvr` service, and has no healthcheck. 6.1 deletes it afterwards, so 5.3 runs first (P38, P40).
- [x] 5.4 Keep `src/lib/zero/read.remote.ts` as a stub: the same `query(...)` over the `$lib/sync` body, with a one-line comment that it goes one release after this one (issue 1252). Add `src/lib/sync/read.remote.ts` as the remote screens import. Verify both endpoint ids appear in the build's remote manifest, a `read.remote.test.ts` case calls the stub's export, and a tab loaded on the previous release reads the "last edited" log after the new build is served
  - Apply note: `src/lib/remote/gates.test.ts:264` needs an entry for the new remote beside the stub's (P15).
- [x] 5.5 Point `src/lib/auth/app/endpoint.server.ts` and `/api/app/v1/read` at the moved modules. Verify `src/lib/auth/app/v1.contract.json`'s test passes unchanged and `/api/app/v1/read` answers a `guidebookAreas` read as before

## 6. e2e and local dev on PowerSync

- [x] 6.1 Make `playwright.config.ts` and `e2e/support.ts` require the local PowerSync service instead of zero-cache; drop `dev:zero` from `package.json`, the `cvr`, `zero` and `zero-perf` services from `docker-compose.yml`, and `PUBLIC_ZERO_URL` from `ci/local.sh`, `stryker/server.sh` and `.env.example`. Verify `npm run test:e2e` names the PowerSync service when it is down and passes when it is up, and `git grep -n -E "dev:zero|PUBLIC_ZERO_URL" -- package.json docker-compose.yml ci stryker .env.example` is empty
- [x] 6.2 Update `memlab/` references to the Zero client. Verify `git grep -n -i "zero" memlab` is empty or names only the library

## 7. Docs and skills

- [x] 7.1 Edit AGENTS.md (commands, writes, engine-seam, e2e and drive lines, schema-change steps, twins rule) and CONTEXT.md ("engine seam") for one engine. Verify `git grep -n -i "zero-cache\|dev:zero\|twin\|PUBLIC_SYNC_ENGINE" AGENTS.md CONTEXT.md` is empty
- [x] 7.2 Update `openspec/config.yaml` context (reads, writes, schema pipeline) and README. Verify the same grep over them is empty
- [x] 7.3 Rename `.agents/skills/zero-schema-change` to `schema-change` and rewrite it, `scaffold-entity`, `grnyte-verify` and `review-loop` for PowerSync. If the sandbox denies the write, hand the user the diff. Verify `git grep -n -i "zero" .agents/skills` names only the library
  - Apply note: `.claude/skills/zero-schema-change` is a committed symlink to the old folder and `.claude/skills` is write-denied to agents; the user replaces it with a `schema-change` symlink (P16).
- [x] 7.4 Edit `openspec/specs/sync/engine-switch/spec.md`'s Purpose to describe one engine and no build switch. Verify `openspec validate --specs --strict` passes

## 8. PR 1 verification sweep

- [x] 8.1 Over the touched paths: `npx prettier --write`, `npx eslint`, `npx vitest run --project server`, `--project server-serial` and `--project browser`, typecheck with `./node_modules/.bin/svelte-check --tsconfig ./tsconfig.json`. All green
- [x] 8.2 `npm run lint:unused`, `lint:duplication`, `lint:health`. `lint:unused` green; the two baselines do not grow
- [x] 8.3 `git grep -n -i -E "zero-svelte|zero-cache|\\$lib/zero/|api/zero|dev:zero|generate:zero|PUBLIC_SYNC_ENGINE|zero_0" -- . ':!openspec/changes/archive' ':!drizzle'` lists only the `read.remote.ts` stub, `deployment/` and the deploy and backup workflows (PR 2), this change, the main specs this change modifies (synced at archive), and `openspec/changes/migrate-sync-to-powersync-milestone/`
  - Apply note: stale Zero prose the grep does not catch: `src/sw.ts:189,233,277`, `.storybook/GlobalStateDecorator.svelte:8`, `.github/workflows/post-deploy.yml:57`, `src/lib/entities/feedback/mutators.server.ts:8`, `playwright.config.ts:14,26`, e2e comments (`back-navigation.spec.ts:43,114`, `form-seeding.spec.ts:87`, `invite.spec.ts:179-180`, `scroll-restoration.spec.ts:123`, `undo-restore.spec.ts:87`, `prod-smoke.spec.ts:6,10`). Fix them in passing (P24).
- [x] 8.4 Drive the running app at 375x667 and 1280x800: area page, log an ascent, favorite toggle, feed pill, inbox, search, explore map, sync health page, sign-out and back in. In devtools, no request to zero-cache and no `rep:` database left after the first start
- [x] 8.5 Gate check before merge: date is 2026-12-13 or later; no rollback trigger (design.md, "Merge gate") since 2026-11-29; one more PowerSync production release shipped. Record each in the PR
  - Apply note: the Instant Rollback target is a frozen pre-2026-11-29 build; list the security-relevant merges and migrations since then in the PR, so whoever rolls back knows what returns, and prefer a revert where one fixes the problem (P35).

## 9. PR 2: deployment and CI after the release

- [ ] 9.1 Rename `deploy-zero.yml` to `deploy-vps.yml`; drop the zero-cache and CVR services from the compose file it deploys, the `src/lib/sync/**` trigger and the `ZERO_*` secret mappings. Verify a manual run deploys PowerSync and nginx-main only, and nginx-main starts with no `zero-server-prod` upstream
- [ ] 9.2 Give `backup-db.yml` its own DB URL secret and a network that is not `deployment_zero_network`. Verify one manual backup run succeeds before group 10 deletes `ZERO_UPSTREAM_DB`
- [ ] 9.3 Delete `deployment/nginx.zero.conf`'s Zero site and the Zero lines in `secrets.mjs`, `SECRETS.md`, `README.md`, `RESTORE.md`. Verify `npm run check:prod` passes and the 8.3 grep lists only this change, the modified main specs and the milestone change

## 10. Teardown (local runbook, outside git)

- [ ] 10.1 Write the runbook as a gitignored file in the main checkout's `docs/`: consumers of each `ZERO_*` secret, slot-lag check, the pre-drop listing of the `zero*` schemas, the drop order, and the rollback steps. Verify it names every secret `deploy-zero.yml` mapped
  - Apply note: deleting `ZERO_UPSTREAM_DB` from Bitwarden revokes nothing: drop its Postgres role or its replication right if only zero-cache used it, or rotate it after 9.2's backup run if the new backup secret reuses it. Add `pg_event_trigger` to the pre-drop listing (P6).
- [ ] 10.2 Run it on production: new backup secret checked; `docker volume rm deployment_zero_data_prod deployment_cvr_data_prod` so `zero_data_prod` (a SQLite copy of replicated production tables) and `cvr_data_prod` go (never `docker compose down -v`: the old compose project is `deployment`, the live one's name, so it would stop PowerSync and delete its Mongo volume); remove `$HOME/zero-deployment`, whose `.env.prod` still holds `ZERO_*` (9.1 deploys to `$HOME/vps-deployment`); DNS record and nginx site removed; `ZERO_*` and `PUBLIC_ZERO_URL` removed from Bitwarden and Vercel; in production Postgres drop the slot, the publication and the `zero*` schemas (zero-cache keeps its change log there; there is no separate change database). Verify `select slot_name from pg_replication_slots` and `select pubname from pg_publication` list nothing of Zero, `docker volume ls` on the VPS lists no `zero_data_prod` or `cvr_data_prod`, `grep -c '^ZERO_'` over every `.env.prod` on the VPS is 0, and the domain no longer resolves
  - Apply note: `deployment/.env.prod` holds `ZERO_UPSTREAM_DB` but PowerSync and its compactor load it too (`docker-compose.zero.yml:116,152`): it stays, without `ZERO_*` after PR 2's deploy. `env.zero` exists only on the deploy runner, which deletes it (`deploy-zero.yml:154-178`) (P34, P37).
- [ ] 10.3 Drop the dev database's Zero schemas and slot through the dev recipe. Verify the same two queries on dev

## Workflow follow-up

- File the follow-up for the `read.remote.ts` stub removal and the `@rocicorp/zero` maintenance risk on issue 1252.
- Archive the change after PR 2 and the teardown, then close issue 1152 by hand.
