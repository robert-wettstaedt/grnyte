# grnyte web

TypeScript, npm. SvelteKit, Skeleton (<https://www.skeleton.dev/llms.txt>), Paraglide JS (i18n),
PowerSync (sync), Zero's query and mutator library (<https://zero.rocicorp.dev/llms.txt>, server side only),
Supabase, Drizzle ORM.

## Commands

- `npm run dev`: app on :3000
- `npm run check`: svelte-check + tsc. Its `svelte-kit sync` 500s a running dev server (the sandbox
  cannot read `.env`, which lives in `apps/web/`; tell: `$env/static` "has no exported member"). Beside a live server run
  `../../node_modules/.bin/svelte-check --tsconfig ./tsconfig.json` from `apps/web` instead.
- `npm run generate`: Drizzle, ZQL and PowerSync schemas and GoTrue email templates. `npm run migrate` applies migrations
- `npm test`: vitest. `npm run storybook` for primitives
- `npm run test:e2e`: Playwright. Needs local Supabase, `npm run dev`, the local PowerSync service, a live
  `RESEND_API_KEY` and `E2E_PASSWORD` in `.env`; the spec names whatever is missing

## Conventions

- Rules for one area live in `.claude/rules/` and load with matching files. Without that support, or before adding such
  code elsewhere, read the file: `maps.md` (OpenLayers, attributions), `form-seeding.md` (add/edit forms, `was`),
  `write-queue.md` (mutators queued on the device).
- Writes are Zero custom mutators: client def in `<entity>/write/mutators.ts`, server def in
  `<entity>/write/mutators.server.ts`, aggregated in `$lib/sync/zero/mutators*.ts`. The server def wraps a
  handler from one of the entity's `*.server.ts` files in `asCaller` (RLS), or `asPrivileged` only where the body
  used `pinnedTx` or a merge repoints other people's rows after caller-run gates; `gates.test.ts`
  holds both to a named gate. Components write through the entity's `writes.ts`, never `mutators` or `write` directly.
- Toggles write optimistically (on a synced row through `createWanted`, a queued one through `createTap`, both in
  `$lib/ui/connectivity/wanted.svelte`). A tap shows until the device has synced past its write, never only until the
  read equals it, which may never happen.
  Forms, creates and deletes await `.server`, unless the mutator is queued.
- Remote functions are for auth and account, upload steps, region invitations, hand-over and deletion, one-off sends
  (`sendTestPush`, `replyToFeedback`), error logging and server reads. Every new server-owned auth step also gets an
  `/api/app/v1/` endpoint through `appEndpoint`, over the same handler body.
- A mutation on an existing row gates through `requireRow` / `requireRowForm`
  (`$lib/infra/remote/access/require.server`), so the permission check sees stored data, never request input.
  Never hand-roll `findFirst` + 404 + `can*`. Exception: writers of `regions.settings`, which need a lock.
- Every write to `regions.settings` goes through `entities/membership/region/settings/settings.server.ts` (locks, proves
  the key read whole, merges). Read it first. Only `e2e/fixtures.ts` inserting a region skips it,
  typing the blob as `RegionSettings` (a mistyped `attributions` is silently dropped on read), and
  `split-region` copying the source's blob verbatim into new regions under its row lock.
- Form fields live in a per-mount `createFormStore` (`$lib/components/forms/core/store.svelte`). Only auth pages
  and sign-out use Kit remote forms.
- Icons: `<Icon name="...">`, with a name from the shared list (`@grnyte/shared/theme/icons`), which the app draws
  too. Only `icons.ts` and `Icon.svelte` import lucide here, and only `src/icons/generated.ts` in `apps/native`.
- The page is pinch-zoomable (no `maximum-scale`). A floating control over a map or topo gets
  `no-page-zoom`; the tab bar, topo header and topo editor HUD (`touch-manipulation`) never do,
  they are the way back out. Text fields
  on a coarse pointer render at 16px or more, or iOS zooms the page on focus.
- An entity detail URL used as a VALUE (`redirectTo`, `cancelTo`, `back()`/`exit()`/`push()`, an
  href prop) comes from `entityHref(kind, id)` (`$lib/entities/ref/href`). An `<a href>` that
  `svelte/no-navigation-without-resolve` can trace keeps its literal `resolve()`, as do routes
  without params (`/settings`, `/explore`, `/legal/*`). Keep both spellings.
- Scroll containers come from `$lib/ui/navigation/scroll`: `createScrollSurface()` on the layout's `<main>`
  (re-exported as `snapshot`), or `resetOnNavigate` for surfaces without a history entry (explore
  sheet and panel). The PATHNAME decides reset vs keep. Forwarding to a canonical URL uses
  `redirectTo`. Sheets reset, never restore.
- Conditional UI an `{#if}` toggles on a press gets a `svelte/transition`: `slide` disclosure or
  row, `fade` overlay or swap, `scale` badge, `fly` from an edge. 150ms unless a neighbour differs,
  duration always from `motion(base)` (`$lib/ui/context/motion.svelte`), `prefersStill()` to skip.
  Never build your own media query. Tailwind `transition-*` only for already-mounted elements.
- A section backed by a non-primary query decides its space before it loads: known from on-screen
  data, reserve exactly that or render nothing; unknown with an empty state, always render it;
  unknown without one, place it low. Never insert above rendered content or collapse reserved
  space. Skeletons wait ~250 ms.
- Collection summaries (counts, charts, "n of N", sibling nav) read `summaryOf(phase, value)`
  (`@grnyte/shared/sync/phase`), never `phase.kind === 'answered'`, which is for absence claims,
  form seeds and action gates. No component draws its own syncing pill: use
  `createPillSurface` / `pillSurface().offer` (`$lib/ui/connectivity/pill.svelte`); incidental lookups use `quietly`.
- Page chrome renders in every state: `PageHeader` and the width container sit outside
  `QueryState`. Form screens get this from `Form`'s `waitFor`; one seeding at mount outside `Form`
  (`BlockForm`) is wrapped in `FormGate` by its caller.
- A nested `Modal` must not unmount its opener in the same flush (zag throws, the app stays
  `aria-hidden`): close, `await tick()`, then unmount (`topos/edit`'s `addRouteLine`).
  `Modal.svelte` closes itself in `beforeNavigate` on a PATHNAME change only. Desktop-only
  (`panel` + `backdrop={true}`); neither 375px nor jsdom can show it.
- Reuse before building: grep first; refactor a near fit into `$lib` instead of copying. Prefer an
  entity DTO prop over many props. An entity lives in `src/lib/entities/<domain>/<name>/`: `model/` (dto,
  mapper, queries, resources), `write/` (writes, mutators, mutators.server, queue), then at most 5
  sub-feature folders, no loose files at its root. `entities/guidebook/area/` is the
  template. Its `can*` rules sit in `@grnyte/shared/entities/<domain>/<name>/permissions`.
- At most 7 modules per folder under `src/lib`: a source file with its tests, stories and fixtures is one
  module, a subfolder is one. Group by sub-feature, never by kind of file (no `server/` or `tests/` folders);
  a component owned by one entity sits in that entity's folder. No barrel files. Exempt: `src/routes`,
  generated folders (`paraglide`), and list-like folders (`infra/db/scripts/migrations`, `entities/feed/event/cases`).
- Display names come from the mapper only, typed as branded `DisplayName`
  (`entities/ref/displayName.ts`): `toDisplayName`, or an own helper only if it answers differently
  (`blockName`). Never inline `name ?? ''`; pass `locale` on the server; fixtures use the helpers.
- Read `entities/guidebook/block/order/order.ts` before changing block ordering.
- Schema changes go through `/schema-change`.
- Joining `auth.users` and `public.users` needs `alias(authUsers, 'auth_user')`
  (`drizzle-orm/pg-core`), or it throws `42P09` at runtime with nothing catching it earlier
  (`adminRecipients.server.ts`).
- A PowerSync service or `@powersync/web` upgrade: every client syncs through the alpha `/sync/checkpoint-request`,
  and a broken one stops all syncing. Before it reaches production, check on the local stack that the app connects,
  reconnects after a reload and an offline/online toggle, a queued ascent uploads and confirms, and the service log
  shows `POST /sync/checkpoint-request` answered 200.
- Verify by driving the running app at BOTH 375x667 and 1280x800, not just typechecking.
- A screen reads live from the device's synced streams, or through a
  server read (`readQuery`) where no stream holds the rows, which is not live. e2e and drives need the local
  PowerSync service (`deployment/docker-compose.powersync.local.yml`).
- Browser floor: check features against `build.target` pinned in `vite.config.ts`. It lowers syntax
  but never polyfills, so a missing JS built-in (`Object.groupBy`, `Set.prototype.union`) needs a
  feature check and fallback. Raise the floor only as a product decision, never to `safari17.5`
  (breaks Skeleton's `light-dark()`). The pin skips pre-bundled deps and `src/sw.ts`.
- Server runtime: `engines.node` mirrors Vercel's newest runtime. Server files may use current-Node
  built-ins; anything under `src/lib/` a client can reach inherits the browser floor.

---

Use the Svelte MCP server for non-trivial Svelte 5 / SvelteKit work, and run `svelte-autofixer` on
Svelte code you write.
