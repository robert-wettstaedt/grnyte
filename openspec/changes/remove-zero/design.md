# Design

## Context

See proposal.md for why. What shapes the approach:

- Production builds with `PUBLIC_SYNC_ENGINE=powersync`. The code default is still Zero, enforced by `vite.sync-engine.ts`
  (`syncEngine`, `zeroGuard`, `zeroClientGuard`, `twinResolver`) and read again in `svelte.config.js` for the version
  name (`${commit}-${engine}`).
- `twinResolver` swaps 23 modules for their `*.powersync.*` twin (`apps/web/src/lib/sync/powersync/twins.ts`): 17 entity
  `resources.svelte.ts`, `favorite/save.svelte.ts`, `EntitySearch/search.svelte.ts`, `map/explore/exploreData.svelte.ts`,
  `zero/source.svelte.ts`, `zero/write.ts`, `state/engine.ts`. Screens import the base path.
- `apps/web/src/lib/zero/` mixes Zero-only and shared code, sometimes in one file:
  - Zero client only: `z.svelte.ts` (the only `zero-svelte` import), the Zero `source.svelte.ts` and `write.ts`, and
    `waitForRow.ts` (imported only by Zero entity resources).
  - Mixed: `authRecovery.ts` is Zero's sign-in recovery loop, but `checkSession.ts` (the PowerSync session check)
    imports its `isDefinitiveRefusal`. `guidebook.ts` holds Zero preload reads (`guidebookReads`,
    `guidebookReadRegistrations`) and `guidebookQueryDefs`, which `queries.ts` spreads into the shared registry that
    `readQuery` and `/api/app/v1/read` serve. `server/mutate.server.ts` holds Zero's push processor (`handleMutate`)
    and also `dbProvider` and `mutationCaller` (token check, live session, 401), which the write route
    (`syncMutate.server.ts`) and `read.server.ts` import. `server/mutate.server.test.ts` holds the only tests of
    `asCaller` as `app_writer`, RLS under `asCaller` versus `asPrivileged`, and the server registry.
  - Engine neutral: `resource.svelte.ts`, `queries.ts`, `filters.ts`, `permissions.ts`, `mutators*.ts`, `types.ts`,
    `writeResult.ts`, `connection.ts`, `checkSession.ts`, `offline.ts`, `deleting.svelte.ts`, `read.server.ts`,
    `read.remote.ts`, `server/{caller,serverMutator,syncMutate,readSlots}.server.ts`, `zero-schema*.ts`. Only
    `coverage.ts` has no importer but tests.
- `deploy-zero.yml` redeploys the whole VPS stack (zero-cache, CVR, PowerSync, Mongo, nginx-main) on any push to main
  touching `apps/web/src/lib/zero/**`, and zero-cache bind-mounts `apps/web/src/lib/zero/zero-schema*.ts`
  (`deployment/docker-compose.zero.yml:68-69`). zero-cache keeps its change log in the production database
  (`ZERO_UPSTREAM_DB`); only the CVR database runs separately, in its own container.
- `@rocicorp/zero` is not only a server library: the PowerSync `source.powersync.svelte.ts` uses
  `@rocicorp/zero/bindings` to bind ZQL queries, and `resource.svelte.ts` its types. It stays (issue 1252 replaces it).
- Mutator tests push through `apps/web/src/lib/infra/remote/harness/testHarness.ts`, which already has a write-route branch
  (`MUTATE_ROUTE=sync`, the CI `write-route` job). The default branch posts to `/api/zero/mutate` and cleans `zero_0.*`.
- e2e: `e2e/support.ts` already accepts a PowerSync stack (`POWERSYNC`) and otherwise demands zero-cache.
- Sign-out drops Zero's IndexedDB through `dropAllDatabases()` (`apps/web/src/lib/ui/pwa/worker/wipe.ts`). The browser floor is
  `firefox115`, which lacks `indexedDB.databases()`.

## Goals / Non-Goals

**Goals:**

- One build, PowerSync, with nothing left that starts or talks to Zero's client or server.
- Every engine-neutral module under `apps/web/src/lib/sync/`, so the library swap in 1252 stays inside one folder.
- Tests, e2e and drives run the path production runs.

**Non-Goals:**

- Behaviour changes to any read or write. Every screen renders and writes as it does on the PowerSync build today.
- A replacement for `zeroClientGuard`. With `zero-svelte` uninstalled and `z.svelte.ts` deleted, nothing builds a Zero
  client; a `new Zero` from `@rocicorp/zero` would be a deliberate act review catches.

## Decisions

**Two PRs, code first.** PR 1 removes the code. PR 2 (deployment and CI pieces tied to the VPS) merges after PR 1 has
been live and stable for about 3 days, so a release rollback in between still finds zero-cache serving old tabs.
Rejected: one PR, and teardown on release day.

**Merge gate.** PR 1 merges on or after 2026-12-13, once one more production release has shipped on PowerSync since
the switch on 2026-11-29 and no rollback trigger has fired since then. The triggers are the cutover's: sync health
unhealthy for over 15 minutes and not fixable forward; lost or refused writes; sign-in or first sync failing for real
users. Slower but working is fixed forward and is no trigger. The rollback itself is Vercel Instant Rollback to the last
Zero deployment, which keeps its own build and env; it works for as long as zero-cache runs.

**PR 1 keeps zero-cache deployable.** Merging PR 1 touches the deploy workflow's path trigger, which redeploys the
whole VPS stack. So PR 1 points `deploy-zero.yml`'s trigger at `apps/web/src/lib/sync/**` and zero-cache's two schema bind
mounts at the moved files. `zql-schema.ts` stays at the container path `ZERO_SCHEMA_PATH` names
(`/opt/app/zero-schema.ts`), but its generated file is mounted under its new name (`/opt/app/zql-schema.gen.ts`),
because the schema imports it by file name at runtime and a wrong name is `ERR_MODULE_NOT_FOUND` at boot. The check
boots zero-cache from the production compose definition (or `zero-perf`, which mirrors its mounts), not `dev:zero`,
which reads the schema path directly. zero-cache then restarts with the same schema it runs
today, nginx-main keeps its `zero-server-prod` upstream, and the Zero rollback above stays available until the
teardown. The `/api/zero/*` routes it calls are gone from the new app but come back with a rollback to a Zero
deployment. Rejected: dropping the trigger (the next PowerSync deploy would still mount missing files), and removing
zero-cache in PR 1 (it ends the rollback window early).

**Twins become base files.** For each pair, the twin's content replaces the base file (`git mv` the twin over it) and
the Zero original goes. Importers already use the base path, so no screen changes. `twins.ts`, `twins.test.ts`,
`twinResolver`, `zeroGuard`, `zeroClientGuard` and `syncEngine` go; `powerSyncJspi()` moves into `vite.config.ts`,
unconditional, and `vite.sync-engine.ts` goes. Rejected: keeping the variable with one value, or `twins.ts` for a later engine.

**A leftover `PUBLIC_SYNC_ENGINE` is ignored.** Nothing reads it, so Vercel's value can be removed at release without
a failing build in between.

**Version name is the commit SHA.** `svelte.config.js` drops `-${engine}`. The first deploy is a new commit, so open
tabs reload once through `state/pwa/serviceWorker.ts`.

**Neutral modules move to `apps/web/src/lib/sync/`**, `apps/web/src/lib/sync/server/` for the server ones, keeping file names, except
`zero-schema*.ts`, which becomes `zql-schema*.ts`, written by `generate:zql` (the renamed `generate:zero`,
`drizzle-zero` unchanged). `apps/web/src/lib/sync/powersync/` keeps the engine. The move is one mechanical commit of path rewrites
(`$lib/zero/` to `$lib/sync/`), separate from the deletions, so review can skim it. Rejected: merging into
`apps/web/src/lib/sync/powersync/`, or staying in `apps/web/src/lib/zero/`.

**`readQuery` moves with a one-release stub.** `apps/web/src/lib/sync/read.remote.ts` holds the remote. Kit hashes the file
path into the endpoint id and has no override, so `apps/web/src/lib/zero/read.remote.ts` stays one release with the same
`query(...)` over the same body and a comment naming its removal (tracked on 1252). It is the only file left in
`apps/web/src/lib/zero/`. No other `.remote.ts` lives there.

**Zero's IndexedDB goes once, without Zero.** A start-up step in `apps/web/src/lib/ui/state/pwa/` (beside `wipe.ts`) reads the
database names from Zero's registry database `replicache-dbs-v0`, deletes each with `indexedDB.deleteDatabase`, then
the registry, and sets a `localStorage` marker on success so later starts skip it. A blocked or failed delete leaves the
marker unset and never awaits on the start path. Its comment gives the removal date 2027-05-16. `wipe.ts` replaces
`dropAllDatabases()` with an awaited call of the same step, so sign-out still clears a copy a blocked start-up delete
left behind. Reading the registry instead of `indexedDB.databases()` keeps Firefox 115 covered. A test runs
Zero's own `dropAllDatabases` and the new step over the same fake IndexedDB, so a wrong name fails while the library is
still installed. Rejected: leaving them for eviction; keeping the Zero client for the wipe.

**Mutator tests run through the write route.** `testHarness.ts` calls `handleSyncMutate` for every push; the Zero
branch, `MUTATE_ROUTE`, the `zero_0` cleanup and the CI `write-route` job go. `zero_0` leaves `ci/shim.sql`.
`server/mutate.server.test.ts` is split, not deleted: its cases about shared code (revoked session, `app_writer`
claims, generic errors, fingerprints, `asCaller` versus `asPrivileged`, afterCommit, the server registry) move to
`syncMutate.server.test.ts` through its `registry` option, and only the Zero bookkeeping cases go. `dbProvider` and
`mutationCaller` move out of `mutate.server.ts` unchanged before `handleMutate` is deleted, so the write route keeps its
live-session check. `mutateAuth.server.test.ts` and `api/zero/get-queries/getQueries.server.test.ts` cover only the
Zero routes and go with them; `unlink.gotrue.server.test.ts` keeps its 401 check through `handleSyncMutate`. The
re-pointed harness is seen red once: drop a `requireRow` gate from one handler, run its suite, see it fail, revert.

**What only Zero needed goes too.** Code the twins merge leaves dead is removed before the move, so the move stays
mechanical: the `ttl` option (`ttlSource` ignores it on PowerSync), `syncCaughtUp` (always true), Zero's ping
tightening, the connection states PowerSync never reports (it reports `connected` and `connecting`), and Zero's offline
keep policy. The last is removed only after checking it never answers a PowerSync server read offline, since that would
be a behaviour change. Rejected: leaving them for 1252, which would then have to tell dead code from library seams.

**Mixed modules are split, not deleted.** `isDefinitiveRefusal` moves into `checkSession.ts` before the rest of
`authRecovery.ts` goes. `guidebookQueryDefs` stays in the shared registry, so `readQuery` and `/api/app/v1/read`
answer the same query names (no native-facing narrowing); only the Zero preload exports of `guidebook.ts` go.

**e2e and drives use the PowerSync build.** `playwright.config.ts` and `e2e/support.ts` require the local PowerSync
service (`deployment/docker-compose.powersync.local.yml`) and `PUBLIC_SYNC_ENGINE` no longer matters. AGENTS.md's
e2e prerequisites and "engine seam" lines change to match.

**Postgres and VPS teardown is a local runbook, not a migration.** No migration ever created Zero's publication, and
everything in Zero's schemas and volumes is derived. There is no separate change database: zero-cache keeps its change
log in production Postgres, so in production the runbook drops only the slot, the publication and the `zero*` schemas,
after listing their tables (and any event trigger) to confirm they are derived, with no dump. On the VPS it removes the
zero-cache and CVR containers with their volumes (`zero_data_prod` holds a SQLite copy of replicated production
tables, so it must not outlive the teardown). `.env.prod` stays, since PowerSync loads it; PR 2's deploy rewrites it
without `ZERO_*`, and the runbook checks no `ZERO_*` value is left in it. Dev drops its Zero state
through its own recipe; CI never had any beyond `zero_0`.

**Reads and writes after the change.** Reads are PowerSync queries through the entity `resources.svelte.ts` (the former
twins), plus server reads through `readQuery` for what the device does not hold. Writes are the same custom mutators,
sent to `/api/sync/mutate` or queued per `queueable.ts`. Remote functions stay where AGENTS.md lists them. No schema
change and no backfill.

## Risks / Trade-offs

- [A rollback after the teardown] → Zero returns only through a revert plus a zero-cache replica rebuild (hours). The
  merge gate and keeping zero-cache running until the teardown bound this; before the teardown, Vercel Instant
  Rollback still works.
- [Zero's slot falls behind while zero-cache runs with no clients] → the runbook checks slot lag daily until the
  teardown and drops the slot early if it grows.
- [PR 1's merge redeploys the VPS stack, PowerSync included] → the stack restarts as on any deploy today; zero-cache
  starts from the moved schema files, which task 5.3 checks on the local stack before merge.
- [`backup-db` loses its DB URL when `ZERO_UPSTREAM_DB` goes] → PR 2 adds its own secret first, one backup run is
  checked, and only then the old secret is deleted.
- [A deleted secret was shared with another service] → the runbook lists every consumer of `ZERO_UPSTREAM_DB` and
  `ZERO_AUTH_*` before deleting; it rotates only a secret zero-cache held that the app still uses.
- [The pinned `@rocicorp/zero` goes unmaintained with no client left to test an upgrade against] → recorded on 1252.
- [A big mechanical move hides a real change] → the move lands as its own commit with no other edits, checked with
  `git diff -M --stat` showing renames only.
- [`lint:unused` misses Svelte template reads] → follow the AGENTS.md `fallow-ignore` rule rather than keeping dead
  exports.

## Migration Plan

1. PR 1 on this branch: code, tests, docs. Review now, merge on or after 2026-12-13 under the gate above.
2. At release: remove `PUBLIC_SYNC_ENGINE` and `PUBLIC_ZERO_URL` from Vercel (both environments) and Bitwarden.
3. About 3 days later, with the release stable: PR 2 (`deploy-vps.yml`, `backup-db.yml`, `deployment/`), then the
   runbook: new backup secret and one checked backup run, zero-cache and CVR down with their volumes, env files, DNS
   record and nginx site, `ZERO_*` secrets, Postgres drops.
4. Rollback: before step 3, revert PR 1 and redeploy for a PowerSync problem, or Vercel Instant Rollback to the last
   Zero deployment for a trigger above; zero-cache still runs. After step 3, revert both PRs, recreate the publication
   and slot, and rebuild the replica.

## Open Questions

- Exact object store layout of `replicache-dbs-v0` in 1.11.1. The pinning test above settles it during apply without
  changing the approach.
