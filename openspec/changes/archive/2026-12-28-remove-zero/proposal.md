# Proposal

## Why

Production has run on PowerSync since the PWA cutover on 2026-11-29. Zero now only costs: zero-cache and its two
databases on the VPS, a replication slot on production Postgres, a build switch nobody turns, a second set of twin
modules, and docs and skills that teach an engine the app no longer runs. The cutover kept Zero as a rollback for at
least 14 days. That window closes on 2026-12-13, so the removal can be reviewed now and merged after it.

## What Changes

- **BREAKING (build)**: `PUBLIC_SYNC_ENGINE` goes, with `zeroGuard` and `zeroClientGuard`. Every build is the
  PowerSync build. A leftover value is ignored, not refused. Kit's version name becomes the commit SHA alone, so tabs
  open across the first deploy reload once.
- Each `*.powersync.*` twin becomes its base file. The Zero originals, `apps/web/src/lib/sync/powersync/twins.ts` and its test go.
- The Zero client goes: `zero-svelte`, `z.svelte.ts`, the Zero `source.svelte.ts` and `write.ts`, `waitForRow.ts`,
  Zero's sign-in recovery in `authRecovery.ts` and its preload reads in `guidebook.ts`, and every Zero-only branch in
  shared state. What PowerSync shares from those files stays: `isDefinitiveRefusal` (the session check) and
  `guidebookQueryDefs` (served by `readQuery` and `/api/app/v1/read`).
- Code that only Zero needed in the modules that stay goes: the no-op `ttl` option, `syncCaughtUp`, Zero's ping
  tightening, the connection states PowerSync never reports, Zero's offline keep policy (after a check that no server
  read relies on it), and `vite.sync-engine.ts`.
- `/api/zero/get-queries` and `/api/zero/mutate` go. Only zero-cache calls them. Zero's push processor goes with them;
  the token and live-session check and the database provider it also holds move unchanged to the write route.
- Engine-neutral modules move from `apps/web/src/lib/zero/` to `apps/web/src/lib/sync/`, and their 170-odd importers follow.
  `@rocicorp/zero` stays as the mutator, ZQL and query-binding library behind `/api/sync/mutate`, `readQuery` and the
  PowerSync source (replacing it is issue 1252).
- **Client-breaking, mitigated**: the remote `readQuery` moves to `apps/web/src/lib/sync/read.remote.ts`. Kit hashes the path
  into the endpoint id, so `apps/web/src/lib/zero/read.remote.ts` stays one release as a stub with the same body, and a tab
  loaded before the deploy keeps reading until it reloads.
- `generate:zero` becomes `generate:zql`, writing the schema next to the neutral modules. `drizzle-zero` stays.
- Devices that never sign out drop Zero's IndexedDB databases once, by name, without a Zero package, until
  2027-05-16. Sign-out no longer calls `dropAllDatabases`.
- Server tests that pushed through Zero's push processor call the write route's handler instead. The tests of shared
  guarantees in the processor's suite (writes as the caller under RLS, privileged writes, the server registry) move to
  the write route's suite; only Zero's bookkeeping tests go. `zero_0` leaves `ci/shim.sql`.
- zero-cache keeps running until the teardown: PR 1 points its schema mounts and its deploy trigger at the moved files,
  so merging PR 1 redeploys it unchanged and the cutover's rollback still works.
- e2e and drives run on the PowerSync build with the local PowerSync service instead of `dev:zero`.
- AGENTS.md, CONTEXT.md, README and the deployment docs drop Zero. The skills `zero-schema-change` (renamed
  `schema-change`), `scaffold-entity`, `grnyte-verify` and `review-loop` are rewritten for PowerSync.
- PR 2, after PR 1 has been live and stable for about 3 days: `deploy-zero.yml` becomes `deploy-vps.yml` without the
  Zero services, `backup-db.yml` gets its own DB URL secret and network, and the Zero nginx site and secret mappings
  go. A local runbook removes zero-cache's DNS record and secrets, the zero-cache and CVR containers with their
  volumes, the `ZERO_*` values on the VPS, and in production Postgres the `zero*` schemas (which hold zero-cache's change log), the
  publication and the replication slot.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sync/engine-switch`: the build switch, the per-engine guards, the dual-engine CI build and the cutover rule are
  removed; the app runs PowerSync alone and a leftover engine setting is ignored.
- `sync/shell`: the Zero-build scenarios go; a device drops what Zero left in its storage.
- `sync/mutations`: writes need a signed-in session without the zero-cache clause.
- `sync/write-path`: the rule that a write decides the same on either route is removed; there is one route.
- `sync/server-reads`: comparisons against a Zero build go; a tab loaded before the release still reads.
- `sync/local-inbox`: the unread cap is stated on its own, not as in a Zero build.
- `auth/access-tokens`: zero-cache leaves the JWKS-outage, no-secret and transition rules; the Zero sync server's key
  switch is removed, its asleep-device scenario moving to the transition rule; the verified-token rule loses Zero's
  client groups and endpoints and names the sync service and the write route.
- `moderation/content-reports`: a closed report stops reading Reported, without the two-build clause.

## Non-goals

- Replacing `@rocicorp/zero` as the server mutator, ZQL and binding library, removing `drizzle-zero`, and renaming
  `zeroShapes`/`zeroKind` in `scripts/generate-powersync-schema.ts`. Issue 1252.
- Feed, inbox and comments offline (R2, issue 1151).
- Rewording requirements that stay true as written. A requirement that loses a Zero scenario is removed and added
  back under a name without the build, since archive refuses a MODIFIED block that drops a scenario.
- Any change to the native app's v1 routes. `/api/app/v1/read` keeps calling the same server read.

## Impact

- **Merge gate**: PR 1 merges on or after 2026-12-13, once one more production release has shipped on PowerSync and
  none of the cutover's rollback triggers has fired since the switch: sync health unhealthy for over 15 minutes and
  not fixable forward, lost or refused writes, or sign-in or first sync failing for real users. PR 2 waits about 3
  days after PR 1 is live.
- **Rollback**: until the teardown, Vercel Instant Rollback to the last Zero deployment still works, since zero-cache
  keeps running. After the teardown, Zero comes back only through a revert plus a zero-cache replica rebuild (hours).
- **VPS deploy**: merging PR 1 triggers the VPS deploy workflow, which restarts the whole stack, PowerSync included,
  as any deploy does today.
- **Code**: `apps/web/src/lib/zero/**` (52 files), about 110 files in `apps/web/src/lib/entities/*` (every `resources.svelte.ts` and its
  twin, `mutators*.ts`, `queries.ts`), `apps/web/src/lib/ui/state/` (`engine*`, `online.svelte.ts`, `global.svelte.ts`,
  `wanted.svelte.ts`, `pwa/wipe.ts`), `apps/web/src/lib/components/` (`StatusBar`, `QueryState`, `EntitySearch`,
  `OfflineNotice`, `Profile`), `apps/web/src/lib/map/explore/`, `apps/web/src/lib/components/forms/`, `apps/web/src/lib/infra/hooks/`, `apps/web/src/lib/infra/remote/harness/testHarness.ts`,
  `apps/web/src/lib/auth/app/endpoint.server.ts`, `apps/web/src/routes/api/zero/**`.
- **Routes**: `/api/zero/get-queries` and `/api/zero/mutate` removed. No page URL changes. `manifest.id` unchanged.
- **Remote functions**: `readQuery` moves path (stub kept one release, as above). No export is renamed.
- **Tables**: no table changes. Postgres loses Zero's derived state only: the `zero*` and `_zero*` schemas (`zero`, `zero_0` and the rest; zero-cache's
  change log among them), the publication and the slot; the CVR database goes with its container (runbook, not a
  migration). `ci/shim.sql` stops creating
  `zero_0`.
- **Dependencies**: `zero-svelte` removed; `@rocicorp/zero` and `drizzle-zero` stay.
- **Config and deploy**: `vite.config.ts`, `vite.sync-engine.ts`, `svelte.config.js`, `package.json` scripts,
  `.env.example`, `playwright.config.ts`, `e2e/support.ts`, `ci/local.sh`, `docker-compose.yml`, `.github/workflows/`
  (`ci.yml` in PR 1; `deploy-zero.yml`, `backup-db.yml` in PR 2), `deployment/`. Vercel's `PUBLIC_SYNC_ENGINE` and
  `PUBLIC_ZERO_URL` are removed at release.
