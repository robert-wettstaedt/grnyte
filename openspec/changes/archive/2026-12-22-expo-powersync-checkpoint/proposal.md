# Proposal

## Why

The native app (#1155) has a plan (`add-native-app`) and a shared library, but no app: `apps/native` does not
exist, and every app issue waits on #1147 to create it on PowerSync. #1147's finish line is the native checkpoint,
which needs a map, the full sign-in and an ascent form, all of which wait on #1147 in turn. This change breaks
that circle: it builds the foundation and measures the checkpoint's numbers early, on the data path the real
screens will use, so a miss on the engine shows before the screens are built.

## What Changes

- A new workspace `apps/native` (`@grnyte/native`): an Expo SDK 58 app with expo-router, bundle ID
  `rocks.grnyte.dev`, generated native folders never committed (`add-native-app` design, decision 20).
- Metro bundles `@grnyte/shared` from source, including its `#` subpath imports. Proven first, since the
  monorepo split left it unverified.
- The app's own PowerSync start over the shared schema, local tables, streams and `createUploader`: open, connect
  with the Supabase access token, send queued writes to `/api/sync/mutate`, reconnect after a return from the
  background. The PWA's start (`db.svelte.ts`) is not extracted.
- Reads through TanStack DB on the PWA's exact versions, with on-demand collections.
- A temporary plain sign-in: email and password at the authentication service, following the client rules
  `auth/native-sign-in` already sets (encrypted session, NFC with one retry as entered). #1274 replaces it.
- The native side of the app version levers (#1238): an update sheet below `optional`, a blocking overlay below
  `required`, `X-App-Version` on every upload, the held write resent on start and on return, and the queue
  uploaded before the local database is reset. The sheet and overlay are temporary plain modals; #1270 replaces
  them and deletes the temporary ones whole.
- A temporary debug screen that runs the early checkpoint: cold start until the first map place is ready to
  draw, first sync of a fresh install, an ascent logged offline, and a one-hour soak with returns from the
  background, on both sync transports. The app keeps the transport that measures better.
- Three rules move into the shared library so both apps use one copy: the version comparison behind
  `app_update_required`, what a refused token means (`checkSession`), and the builder of the on-demand TanStack
  collections with its upstream bug workaround.
- Root tooling learns the new workspace: eslint, fallow, prettier, vitest and a Stryker config.
- #1147's finish line on GitHub is reworded to this scope; the formal checkpoint on the real screens moves to
  #1150, where the roadmap already places it.

Nothing here is client-breaking: no URL, remote function export, mutator, synced table or `manifest.id` changes.
The three moved rules keep their behaviour, and open tabs are unaffected by where the PWA imports them from.

## Non-goals

- The real sign-in screens, social sign-in, sign-up and re-authentication (#1274 to #1277).
- Tabs, stacks, the theme, forms, overlays and settings (#1265 to #1272), and any map (#1286 onward).
- App variants, version numbering, PR checks and the release workflow (#1302 to #1304).
- The app's language runtime (#1301). Temporary screens show English from the shared catalogue.
- Extracting the PWA's engine start into the shared library, and any change to how the PWA syncs.
- The formal native checkpoint and marker drawing time. The early run measures data, not pixels.
- Background sending (#1285), push, images and uploads.
- Schema changes, new `/api/app/v1` routes and new mutators.

## Capabilities

### New Capabilities

- `sync/native-client`: what the native app's sync does for the signed-in account: when it starts and stops, how
  queued writes leave the device, what a return from the background does, and what a sign-out leaves behind.
- `interface/app-updates`: what a native build shows when the server's `app_versions` row is ahead of it, and
  what happens to writes made on an outdated build.

### Modified Capabilities

None. The temporary sign-in implements `auth/native-sign-in`'s existing client requirements without changing
them, and `auth/app-api` already defines `app_update_required`.

## Impact

- New: `apps/native/**`.
- Shared library: `packages/shared/src/app/version.ts` (the comparison from
  `apps/web/src/lib/auth/app/contract/outdated.server.ts`), `packages/shared/src/app/checkSession.ts` (moved from
  `apps/web/src/lib/sync/write/checkSession.ts`), `packages/shared/src/powersync/collections.ts` (the builder from
  `apps/web/src/lib/sync/powersync/live/collections.ts`), new `./app/*` and `./messages/*` exports, the
  dependencies `@tanstack/db` 0.15.1 and `@tanstack/powersync-db-collection` 0.2.12, message keys in
  `packages/shared/messages/en.json` and `de.json`, and a test that both catalogues hold the same keys.
- Web: the importers of the moved rules: `outdated.server.ts`, `live/collections.ts` and its test,
  `ui/connectivity/engine.ts` and its test, `sync/write/write.ts` and its test, `sync/resource/source.svelte.ts`. No
  behaviour change.
- Tables read on the device: `app_versions`, `users`, `region_members`, `regions`, `areas`, `blocks`,
  `geolocations`, `routes` and `ascents`, plus the local queue tables. Every auto-subscribed stream syncs, as in the PWA. Mutators called: `ascents.create` and `ascents.delete`, through the queue. This
  build is their first native reader and caller, recorded per AGENTS.md's deploy-skew rule.
- Routes called: `POST /api/sync/mutate` and the authentication service's password sign-in. No `/api/app/v1`
  route yet.
- Dependencies in `apps/native`: `expo` 58, `react-native` 0.88, `expo-router`,
  `@powersync/react-native` 2.4.1 (the release on the shared library's pinned `@powersync/common` 2.5.0) with
  `@powersync/react` 2.2.1,
  `@op-engineering/op-sqlite`, `@tanstack/react-db` 0.5.11 and `@tanstack/powersync-db-collection` 0.2.12 (the
  PWA's `@tanstack/db` 0.15.1), `@supabase/supabase-js`, `expo-secure-store`, `aes-js`,
  `@react-native-async-storage/async-storage`. Root `overrides` pin one `react` and one `react-native`.
- CI and deploys: the root `npm ci` installs the new workspace everywhere, the web deploy included, so installs
  get slower. The root `npm test` and `npm run check` pick the workspace up through its scripts; CI names its test projects,
  so the app's tests run in CI from #1303.
- Documentation: `apps/native/AGENTS.md`, a line in the root `AGENTS.md`, and CONTEXT.md gains "native
  checkpoint" and "early run" and updates its "client" entry.
- People: an Apple ID signed in to Xcode and an iPhone on a cable for the iPhone runs; the measured runs use a
  production account and log one ascent in a region that has a single member.
