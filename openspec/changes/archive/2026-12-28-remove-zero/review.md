# Plan review: remove-zero

Status: clean

Accepted by the user after round 3 (2026-12-08), with P37's post-round fix unreviewed. Then edited at the user's request: tasks 2.5 and 3.5-3.9 (Zero-only code in kept modules), the test seams S1-S6, and matching lines in design and proposal. Marked clean by the user without a further round; the code review loop covers them.

## Rounds

- Round 1: snapshot `aaabe2e891eca5123cffe03043fa7a1cafa4c0fa`, range `39b29634..aaabe2e8`. Reviewers: reader, grounding, security. Not clean: 9 blockers, 5 majors.
- Round 2: snapshot `3b11cd35d55738078997c216593e670fe718d63e`, diff `aaabe2e8..3b11cd35`. Reviewers: reader (fresh), grounding, security. Not clean: P11 reopened (blocker), 2 majors (P26, P27). All other `fixed` rows confirmed by every reviewer.
- Round 3: snapshot `b7a107a95ce64eb52c71827bb1e5bb89820c5f1a`, diff `3b11cd35..b7a107a9`. Reviewers: reader (fresh), grounding, security. Every `fixed` row confirmed by all three, P11, P26, P27 included. Not clean on one new blocker, P37 (a contradicted file location in the teardown, fixed after the round as a wording change). Round cap reached; P37's fix is unreviewed.

## Paraphrases

### Round 1 (reader)

**What this proposes.** Remove Zero from the app so that every build is the PowerSync build. `PUBLIC_SYNC_ENGINE` and its guards go, each `*.powersync.*` twin replaces its base file, and the Zero client, `/api/zero/*` and the tests that only exercise Zero's push processor are deleted. Modules that do not depend on either engine move from `apps/web/src/lib/zero` to `apps/web/src/lib/sync`; the `readQuery` remote keeps a stub at its old path for one release, and `@rocicorp/zero` stays as the server mutator and ZQL library. Devices delete Zero's IndexedDB once at startup, found through the registry database. PR 2, about 3 days later, removes the VPS deploy pieces, and a local runbook tears down zero-cache and Zero's Postgres state.

**How the existing system works, per this plan.** Production builds with `PUBLIC_SYNC_ENGINE=powersync`, but the code default is still Zero. `vite.sync-engine.ts` swaps 23 modules for their twins and guards the Zero client imports. `apps/web/src/lib/zero` mixes modules only the Zero client uses with modules both engines use (resources, queries, mutators, the read remote, the server mutate helpers). Writes go through `/api/sync/mutate` (PowerSync) or `/api/zero/mutate` (zero-cache), mutator tests have a `MUTATE_ROUTE=sync` branch, and sign-out calls Zero's `dropAllDatabases`.

### Round 2 (reader)

**What this proposes.** Every build becomes the PowerSync build. `PUBLIC_SYNC_ENGINE` and its guards go, and each `*.powersync.*` twin replaces its base file. The Zero client, `/api/zero/*` and Zero's push processor are deleted. Before that, `dbProvider`/`mutationCaller` move out and the shared-code tests are ported to the write route's suite. Mixed modules are split, neutral modules move to `apps/web/src/lib/sync/`, and `read.remote.ts` keeps a stub at its old path for one release. Devices delete Zero's IndexedDB through its registry database, once at start and again at sign-out. PR 1 also repoints zero-cache's schema mounts and deploy trigger so rollback stays possible. It merges on or after 2026-12-13 under a stated gate. PR 2, about 3 days later, removes Zero from the VPS deploy and backup workflows. A local runbook then removes the containers, volumes, env files, secrets and DNS record, plus the slot, publication and schemas in Postgres.

**How the existing system works, per this plan.** Production builds PowerSync, but the code default is still Zero. `vite.sync-engine.ts` swaps 23 twins and guards the Zero client imports, and `svelte.config.js` adds the engine to the version name. `apps/web/src/lib/zero/` mixes Zero-only, neutral and mixed modules (`authRecovery`, `guidebook`, `mutate.server`). `deploy-zero.yml` redeploys the whole VPS stack on any push touching `apps/web/src/lib/zero/**`, and zero-cache bind-mounts the schema files. zero-cache keeps its change log in production Postgres. Mutator tests push through `testHarness.ts` (Zero by default, `MUTATE_ROUTE=sync` for the write route), and sign-out calls `dropAllDatabases`.

Both paraphrases match the intent. "Env files" in the reader's summary led to P34.

## Claim table

Round 1, grounding reviewer, at `aaabe2e8`. Only the claims not marked `holds` are listed; 37 others held.

| claim | artifact | verdict | evidence |
|---|---|---|---|
| `authRecovery.ts` is Zero-client only | design.md, proposal.md | contradicted | `checkSession.ts:2`; `engine.powersync.ts:23` |
| `guidebook.ts` is imported only by Zero entity resources | design.md, proposal.md | contradicted | `queries.ts:18,30`; `offline.ts:97-105` |
| `server/mutate.server.ts` is only Zero's push processor | design.md | contradicted | `mutate.server.ts:17,53`; `syncMutate.server.ts:13`; `read.server.ts:10` |
| `offline.ts`, `deleting.svelte.ts` have no importer outside the folder | design.md | contradicted | `resource.svelte.ts:6`; `QueryState.svelte:8`; `area/writes.ts:4` |
| zero-cache keeps serving until PR 2 | proposal.md, design.md | contradicted | `deploy-zero.yml:7-12`; `docker-compose.zero.yml:68-69` |
| A separate change database exists | proposal.md, design.md, tasks.md | contradicted | no `ZERO_CHANGE_DB` in `docker-compose.zero.yml`, `docker-compose.yml`, `deploy-zero.yml` |
| `ci/local.sh` holds `dev:zero` | tasks.md | contradicted | `ci/local.sh:16` has only `PUBLIC_ZERO_URL` |
| Stryker configs name the old paths | tasks.md | contradicted | only `stryker/server.sh:59` (`PUBLIC_ZERO_URL`) |
| `check-prod.ts` has Zero lines | tasks.md | contradicted | no match |
| `docker-compose.yml` holds `dev:zero` | tasks.md | partly | `cvr`, `zero`, `zero-perf` services (`:6,27,70`) |
| Production builds with `PUBLIC_SYNC_ENGINE=powersync` | design.md | missing | Vercel env, outside the repo |
| Round 2: mounting the renamed files under the old container paths keeps zero-cache booting | design.md, tasks.md 5.3 | contradicted | `zero-schema.ts:2` imports `./zero-schema.gen.ts` by name; `docker-compose.zero.yml:65-67` |
| Round 2: env files holding `ZERO_UPSTREAM_DB` can be removed | tasks.md 10.2 | risky | `.env.prod` is loaded by PowerSync containers (`docker-compose.zero.yml:116,152,178`) |

Round 2 re-checked 14 more claims in the diff (mutate test line refs, `syncMutate` `registry` option, `guidebook.ts` and `authRecovery.ts` exports, the five `ZERO_API_PREFIX`/`PUBLIC_ZERO_URL` files, the `POWERSYNC` branch lines, `svelte.config.test.ts`, volumes, nginx upstream, no change database); all hold.

## Findings

| # | raised by | file:line | severity | claim | status | reason/evidence |
|---|---|---|---|---|---|---|
| P1 | security, reader, grounding | design.md:15, tasks.md 3.2 | blocker | `mutate.server.ts` also exports `dbProvider` and `mutationCaller`, used by the write route and `read.server.ts`; deleting it breaks writes and reads | fixed | Confirmed at `mutate.server.ts:17,53`, `syncMutate.server.ts:13`, `read.server.ts:10`. Task 3.3 moves both unchanged first; design "Mutator tests" paragraph |
| P2 | security | design.md:82, tasks.md 3.2 | blocker | `mutate.server.test.ts` holds the only tests of `asCaller` as `app_writer`, RLS vs `asPrivileged`, the server registry | fixed | Confirmed cases at `:131-410`. Task 3.2 ports them to `syncMutate.server.test.ts`, each seen red |
| P3 | security, reader, grounding | design.md:14, tasks.md 3.1 | blocker | `guidebookQueryDefs` is in the shared registry served by `readQuery` and `/api/app/v1/read` | fixed | Confirmed `queries.ts:18,30`. Defs stay; only `guidebookReads`/`guidebookReadRegistrations` go (task 3.1, design "Mixed modules") |
| P4 | security | proposal.md:36,80, design.md:92, tasks.md 10.2 | blocker | No separate change database; zero-cache's change log is in production Postgres | fixed | No `ZERO_CHANGE_DB` anywhere. Proposal, design teardown paragraph and task 10.2 reworded: only schemas, publication, slot in production |
| P5 | security | tasks.md 10.2 | major | Teardown leaves `zero_data_prod`, `cvr_data_prod` and env files with the DB credential on the VPS | fixed | `docker-compose.zero.yml:219-221`. Task 10.2 adds `down -v`, env file removal, `docker volume ls` check |
| P6 | security | tasks.md 10.1-10.2 | apply-note | Deleting `ZERO_UPSTREAM_DB` revokes no Postgres credential; list event triggers | apply-note | Apply note under 10.1 |
| P7 | security | tasks.md 1.2 | apply-note | Sign-out no longer drops Zero's IDB after a blocked start-up delete | apply-note | Apply note under 1.2; design wipe line updated for coherence |
| P8 | security (nit), reader (major) | access-tokens main spec:97-125 | major | "Synced data reaches only a verified token" keeps Zero client groups and endpoints | fixed | Removed and re-added as "Synced data and writes reach only a verified token" with sync-service and write-route scenarios |
| P9 | reader, grounding | design.md:13-14, tasks.md 3.1 | blocker | `checkSession.ts` imports `isDefinitiveRefusal` from `authRecovery.ts` | fixed | Confirmed `checkSession.ts:2`. Task 3.1 moves it first |
| P10 | reader, grounding | design.md:18-20, tasks.md 3.3 | blocker | `offline.ts` and `deleting.svelte.ts` have importers outside the folder | fixed | Confirmed. Design lists both as neutral; task 3.4 sorts only `coverage.ts` |
| P11 | reader, grounding; reopened round 2 by reader, grounding (security as apply-note) | proposal.md:71-72, design.md:45-48,123; round 2: design "PR 1 keeps zero-cache deployable", tasks.md 5.3 | blocker | PR 1's merge triggers `deploy-zero.yml`, which mounts the moved schema files and restarts the VPS stack. Round 2: the round-1 fix kept the old container path for the gen file, but `zql-schema.ts` imports `./zql-schema.gen.ts` by name, and `dev:zero` never uses the prod mounts | fixed | Round 1: task 5.3, design paragraph. Round 2: confirmed `zero-schema.ts:2`. Gen file now mounted at `/opt/app/zql-schema.gen.ts`; check boots `zero-perf` and is seen red with the old name |
| P12 | reader | proposal.md:69, tasks.md 8.5 | major | No rollback trigger is defined in the change | fixed | Triggers and mechanism stated in proposal Impact and design "Merge gate" |
| P13 | reader | access-tokens delta:48-51 | major | Removing the Zero key-switch drops "Device asleep across the removal of HS256" | fixed | Scenario added to "Both token kinds are accepted for the whole transition" |
| P14 | reader | design.md:47,102-104 | apply-note | Zero-cache runs until PR 2 vs slot with no consumer | fixed | Coherence with P11: design risk now says zero-cache runs until the teardown |
| P15 | reader, grounding | tasks.md 5.1, 5.2, 2.2 | apply-note | Non-import paths miss the rewrite: `vite.config.ts`, `eslint.config.js:168`, `tsconfig.json:5`, fallow config and baselines, `gates.test.ts:264` | apply-note | Apply notes under 2.2, 5.1, 5.4 |
| P16 | reader | tasks.md 7.3 | apply-note | `.claude/skills/zero-schema-change` symlink dangles after the rename | apply-note | Apply note under 7.3 |
| P17 | reader, grounding | tasks.md 2.2, 2.3 | apply-note | 2.2's build comparison doesn't prove parity with today's PowerSync build; other `POWERSYNC` branches; `vite.sync-engine.test.ts`, `svelte.config.test.ts` | apply-note | Task 2.2 and 2.3 text and an apply note |
| P18 | grounding | tasks.md 2.4 | major | 2.4's grep is already empty; branches unnamed | fixed | Task 2.4 names `ZERO_API_PREFIX` sites and connection handling; check now greps five files that exist today |
| P19 | grounding | tasks.md 4.1, 4.3 | major | Checks pass with the task undone | fixed | Both now grep for `MUTATE_ROUTE`, `api/zero`, `zero_0` and the CI variables |
| P20 | grounding | tasks.md 3.2 (check-prod), 5.2 (Stryker), 6.1 (`ci/local.sh`, `docker-compose.yml`) | blocker | Tasks name edit targets that don't exist | fixed | 9.3 drops `check-prod.ts` lines; 5.2 drops Stryker; 6.1 names `stryker/server.sh`, `ci/local.sh` `PUBLIC_ZERO_URL` and the three compose services |
| P21 | security, reader, grounding | tasks.md 3.1, 3.2, 2.1 | apply-note | Untasked tests: `unlink.gotrue.server.test.ts:6`, `similarMatches.svelte.test.ts:29`, `parity.test.ts:3-17` | apply-note | `unlink` folded into task 3.3 (security asked it be re-pointed, not deleted); apply notes under 2.1 and 3.1 |
| P22 | grounding | tasks.md 1.2 | apply-note | `wipe.test.ts` mocks `dropAllDatabases` | apply-note | Apply note under 1.2 |
| P23 | grounding | tasks.md 8.3 | apply-note | The grep also hits main specs and the milestone change | apply-note | 8.3's expected list now names both |
| P24 | reader, grounding | tasks.md 8.3 | nit | Stale Zero prose outside every task | apply-note | Listed under 8.3 |
| P26 | grounding | tasks.md 2.2 | major | `git grep` over untracked `build/client` is always empty, and greps a variable name Vite inlines as a value | fixed | `.gitignore:143`. Check now builds with a sentinel `PUBLIC_ZERO_URL` and `grep -r` for it, seen hit once on the snapshot |
| P27 | reader | access-tokens delta, tasks.md 3.3 | major | The write route's 401 on a JWKS outage (queued writes kept) loses its only test and its spec scenario | fixed | Confirmed `mutate.server.ts:53-66` (`mutationCaller` 401 on any failure), `powersync/queue.ts` `HOLD = {401, 429}`, `mutateAuth.server.test.ts:24`. Scenario "Write during a JWKS outage" added; task 3.2 ports the `unavailable`, expired, invalid cases |
| P28 | grounding, reader | tasks.md 2.4 | apply-note | 2.4's check lists `z.svelte.ts` files 3.1 deletes; `state/engine.ts` branch gone after 2.1 | apply-note | Apply note under 2.4 |
| P29 | security | access-tokens delta | apply-note | "Forged token on a new connection" has no check; "rows of the token's subject" is false (region rows) | apply-note | Wording changed to "rows the token's subject may read"; apply note under 3.2 |
| P30 | grounding | tasks.md 3.2 | apply-note | `:164` region refusal left out | apply-note | Covered by `favorite/mutators.server.test.ts:50` (security); note under 3.2 |
| P31 | reader | tasks.md 3.1 | apply-note | `composite.test.ts` imports the deleted guidebook exports and `coverage.ts` | apply-note | Note under 3.1 |
| P32 | reader | tasks.md 3.3, 4.1 | apply-note | `testHarness.ts` imports `handleMutate` until 4.1 | apply-note | Note under 3.3; `gates.test.ts:265` wording folded into 4.1 |
| P33 | reader | tasks.md 1.2 | apply-note | A blocked `deleteDatabase` stays pending; awaited in `wipe.ts` | apply-note | Note under 1.2 (`WIPE_CAP_MS` already caps the wipe, per security) |
| P34 | grounding | tasks.md 10.2 | apply-note | `.env.prod` holds `ZERO_UPSTREAM_DB` but PowerSync loads it | apply-note | Note under 10.2; task, design and proposal text aligned: `.env.prod` stays without `ZERO_*` |
| P35 | security | design "Merge gate" | apply-note | Instant Rollback brings back a frozen pre-cutover build | apply-note | Note under 8.5 |
| P36 | security | proposal.md Impact | nit | Schema pattern misses the plain `zero` schema | fixed | Proposal now says `zero*` and `_zero*` (`zero`, `zero_0`, ...) |
| P37 | reader, grounding (security as apply-note) | tasks.md 10.2, P34 note, design teardown, proposal PR 2 bullet | blocker | `env.zero` never sits on the VPS; the real credential file `.env.prod` had no check that `ZERO_*` left it | fixed | Confirmed `deploy-zero.yml:154-178`. Text now says `.env.prod` is rewritten without `ZERO_*` (old directory removed if 9.1 renames it); 10.2 verifies `grep -c '^ZERO_'` is 0. Fixed after the capped round, not re-reviewed |
| P38 | reader | tasks.md 5.3 | apply-note | `zero-perf` has no healthcheck; needs `--profile perf` and `cvr` | apply-note | 5.3 now names the observable (running, `:4848`, no `ERR_MODULE_NOT_FOUND`); note under 5.3 |
| P39 | reader | tasks.md 2.2 | apply-note | Sentinel hits only on the snapshot's Zero build | apply-note | 2.2 names the engine |
| P40 | grounding | tasks.md 5.3, 6.1 | nit | 5.3 edits `zero-perf`, 6.1 deletes it | apply-note | Order stated in the 5.3 note |
| P41 | reader | tasks.md 10.2 note | nit | sync-health loads `.env.health`, not `.env.prod` | fixed | Note now cites `:116,152` only |
