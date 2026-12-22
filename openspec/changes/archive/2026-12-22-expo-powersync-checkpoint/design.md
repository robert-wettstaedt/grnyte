# Design

## Context

See proposal.md for why. The facts that shape the approach:

- `apps/native` does not exist. `prototypes/mobile-shell` is an Expo SDK 58.1 app (React Native 0.88.2,
  expo-router 58.1) outside the workspaces; its `metro.config.js` aliases `@grnyte/shared/map/*` and `#map/*` to
  source by hand, because it is not a workspace member.
- `@grnyte/shared` exports raw `.ts` by subpath (`exports`) and imports itself through `#` subpaths (`imports`).
  Metro resolves package `exports` since SDK 53; nothing has shown it resolves `imports`
  (`split-monorepo/design.md`, Risks).
- The shared library pins `@powersync/common` 2.5.0. `@powersync/react-native` 2.4.1 is the release that depends
  on exactly that; it needs `@op-engineering/op-sqlite` 17 or 18 and cannot run in Expo Go. Its docs name async
  iterator polyfills and a Metro setting from the SDK README, and say Expo defaults to HTTP streaming over
  `expo/fetch` while WebSocket can be set.
- The PWA's start is `apps/web/src/lib/sync/powersync/db/db.svelte.ts`: 789 lines of runes and rules (stream
  confirmation, tab locks, markers, refusals, resume). It connects with `checkpointMode: 'requests'` over
  WebSocket, and its token is the Supabase access token (`ui/connectivity/engine.ts`).
- The PWA's uploader is `createUploader({ applied, entries, outdated, refused, send })` from
  `@grnyte/shared/queue/queue`, with `send` posting `{ args, id, name }` to `/api/sync/mutate`
  (`sync/write/write.ts`, `deliver`). `enqueue` writes the optimistic rows and the intent in one transaction.
- The server gates a request that sends `X-App-Version` through `outdatedRefusal`
  (`auth/app/contract/outdated.server.ts`), which answers `app_update_required` with `minVersion`. The web sends
  no version and is never gated. `app_versions` (one row: `optional`, `required`) syncs in the `essentials` stream.
- The PWA's map reads raw SQL (`MAP_SQL` in `@grnyte/shared/powersync/sql`); its other screens read TanStack DB
  collections built in `sync/powersync/live/collections.ts`: on-demand, started on first use, with a workaround
  for an upstream filter bug. On the iPhone PWA an eager start of those collections cost 4.0 s to the first
  marker against 2.2 s.
- `auth/native-sign-in` already requires an encrypted session and NFC normalisation with one retry as entered
  for a native password sign-in, which goes directly to the authentication service.
- The checkpoint bar (`migrate-sync-to-powersync-milestone/design.md`, D13): a real iPhone, a production
  account, cold start to the first map marker under 2 s, first sync of a fresh install for the biggest region
  under 15 s, an offline ascent that reaches the server, a one-hour soak with no reloads.

## Goals / Non-Goals

**Goals:**

- An app package every later app issue can build in, with the shared library imported the documented way.
- One copy of each rule both apps follow. Where the PWA's copy is already framework-free, it moves.
- Early numbers that mean something: taken on Release builds, on devices, through the read paths the real screens
  will use.
- Temporary code that is deleted, not grown: each temporary piece sits in one folder with the issue that removes
  it.

**Non-Goals:**

- A shared engine start. The app's start covers what one process with one account needs; tab locks, markers and
  the refusal list stay in the PWA until a native screen needs them.
- Styling. Temporary screens use React Native's stock components.
- A schema change or backfill: there is none.
- Passing the checkpoint. This change reports numbers; a miss is a decision for the person, not a task here.

## Decisions

### 1. The package

`apps/native`, named `@grnyte/native`, private. `app.config.ts` holds every native setting; `ios/` and `android/`
come from `expo prebuild` and are gitignored. Bundle ID and package `rocks.grnyte.dev`, scheme `rocks.grnyte.dev`,
New Architecture on (the SDK default). The version is `0.1.0` in `app.config.ts`, read at run time through
`expo-constants`; #1302 replaces it with the tag-driven one.

Server addresses come from `EXPO_PUBLIC_API_ORIGIN`, `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
and `EXPO_PUBLIC_POWERSYNC_URL` in `apps/native/.env` (gitignored, with a committed `.env.example`). They are
public values. Development points at the local stack; the measured builds are built with production's values
from `.env.production.local`, which the root `.gitignore` already covers. A cleartext-HTTP allowance for the
local stack applies to development builds only.

Layout, by concern, no barrels:

```
apps/native/
  app.config.ts  metro.config.js  package.json  tsconfig.json  vitest.config.ts  stryker.config.mjs  AGENTS.md
  src/app/            expo-router routes: _layout.tsx, index.tsx
  src/sync/           the PowerSync start, the sender, the collections wrapper
  src/auth/           the session store and the password sign-in
  src/update/         which notice a version calls for
  src/temp/signin/    the plain sign-in screen                    (deleted by #1274)
  src/temp/update/    the plain update sheet and overlay          (deleted by #1270)
  src/temp/debug/     the early-run screen and its measurements   (deleted by #1150)
```

Rules live in plain `.ts` beside the component that shows them, so vitest tests them in Node without a React
Native runtime.

Alternative rejected: growing `prototypes/mobile-shell` into the app. It is a throwaway outside the tooling, and
its Metro aliasing is the workaround this change is meant to make unnecessary.

### 2. Metro over the shared library, proven first

The first code in the package imports one module from `@grnyte/shared` that itself uses a `#` import (for
example `@grnyte/shared/powersync/sql`, which imports `#powersync/cardTree`), and a Release bundle is exported
for both platforms. Order of attempts, stopping at the first that bundles:

1. The default Expo Metro config, since npm workspaces hoist and Expo detects the monorepo.
2. The same with package `imports` resolution switched on, if SDK 58 has the switch.
3. A `resolveRequest` in `metro.config.js` that maps `#<folder>/<file>` requests coming from inside
   `packages/shared` to `packages/shared/src/<folder>/<file>.ts`, generalising the prototype's alias.

The result and the reason are recorded in `apps/native/AGENTS.md`. The app's own code imports
`@grnyte/shared/...` only, never `#`.

### 3. Dependency versions

- `@powersync/react-native` 2.4.1 with `@op-engineering/op-sqlite` at the newest 18.x, so the app, the shared
  library and the PWA share `@powersync/common` 2.5.0. Upgrading PowerSync stays one decision for all three.
- `@tanstack/react-db` 0.5.11 and `@tanstack/powersync-db-collection` 0.2.12, on `@tanstack/db` 0.15.1 as the PWA.
- `expo`, `react-native`, `react` and the Expo modules at the prototype's SDK 58 versions, installed with
  `npx expo install` so they match the SDK.
- Root `overrides` pin `react` and `react-native` to those versions; `npm ls react react-native` shows one copy
  of each.
- The SDK README's async iterator polyfills and Metro setting are applied as written there.

### 4. Three rules move into the shared library

| Rule                                                                                                          | From                                                    | To                                             |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------- |
| the version comparison (`belowMinimum`)                                                                       | `apps/web/src/lib/auth/app/contract/outdated.server.ts` | `packages/shared/src/app/version.ts`           |
| what a refused token means (`checkSession`, `isDefinitiveRefusal`)                                            | `apps/web/src/lib/sync/write/checkSession.ts`           | `packages/shared/src/app/checkSession.ts`      |
| building one on-demand collection per synced table, with the filter workaround (`make`, `withEveryRowFilter`) | `apps/web/src/lib/sync/powersync/live/collections.ts`   | `packages/shared/src/powersync/collections.ts` |

The PWA imports each back. `packages/shared/src/powersync/` then holds seven modules, the library's limit; `app/`
is a new folder for what the app contract shares, with an `./app/*` export.

- `checkSession` moves whole with `checkSession.test.ts` and the fake auth client its tests use
  (`authClient.test-helper.ts`, which becomes `app/authClient.harness.ts`, the library's name for test support;
  the PWA's `write.test.ts` and `engine.svelte.test.ts` import it from there). It is typed against the three auth methods it calls,
  so the library takes no dependency on the Supabase client.
- The collection builder becomes `buildCollections(database)` over `AbstractPowerSyncDatabase`, so neither SDK is
  imported. The PWA keeps its per-account cache and its `registerCollections` call. Of `collections.test.ts`'s
  four tests, the two about the filter are rewritten against `buildCollections` in the library, and the two about
  the cache stay in the PWA. The library gains `@tanstack/db` and `@tanstack/powersync-db-collection` at the
  PWA's versions.
- The version comparison has no test of its own today (it is covered through the endpoint tests); it gets one.

The resume rule (`resume.ts`) does not move: its states feed the PWA's status bar, and the app needs one number
from it. The app keeps its own away threshold, 3 s as the PWA's, since what suspends a native app's connection
is not what freezes a browser tab and the two may part.

Alternative rejected: copies in the app. The filter workaround is a bug fix and the refusal list is a security
rule; neither may exist twice.

### 5. The app's PowerSync start

One module, `src/sync/start.ts`, a plain object with `start(account)`, `stop()`, `signOut()` and `wipe()`, and
no React:

- **Open:** a `PowerSyncDatabase` on op-sqlite with `deviceSchema` from the shared library (the synced tables
  and the local queue tables), in a file named for the account, as the PWA names its file.
- **Connect:** `connect(connector, { checkpointMode: 'requests', connectionMethod })`. `fetchCredentials` returns
  the endpoint and the current access token, or `null` when none can be had right now. `connectionMethod` is
  set by decision 9.
- **Upload:** `createUploader({ entries: sharedQueueable, send, outdated })` from the shared library. `send`
  (`src/sync/send.ts`) posts the body to `${API_ORIGIN}/api/sync/mutate` with `Authorization: Bearer` and
  `X-App-Version`, gives up after 15 s, and answers `undefined` on a network error, as the PWA's sender does. It
  sends only while the stored session belongs to the account the database was opened for, checked before the
  send and again after a renewal. On a 401 it runs the shared `checkSession` with the refused token and that
  account's id, and sends once more if a session came back. `outdated` hands the minimum version to decision 7.
- **Return to the foreground:** an `AppState` listener. On every return it calls the uploader's `resume()`, so a
  held write is tried again. After more than 3 s away it then disconnects and connects again with the same
  connector. `resume()` also runs on start, where it is a no-op unless a refusal came first.
- **`wipe()`:** stop, `disconnectAndClear()`, delete the database file with its `-wal` and `-shm` files, clear
  the session store. It sends nothing and is safe to run twice.
- **`signOut()`:** when the server is reachable, wait until the shared `queuedWrites` reads zero, capped at 5 s
  as the PWA caps it. If changes remain by the shared `queuedChanges(db, READ_STATE)`, which leaves read marks
  out as `sync/offline-writes` requires, it answers their count and does nothing else; the caller asks the
  person and calls it again with `discard: true`, or not at all. Then it signs out at the authentication service
  with `scope: 'local'`, capped at 5 s and its failure ignored (after an offline sign-out the session stays
  listed there until it is ended from another device), then `wipe()`.

**When the session ends without the person asking.** The auth client removes its stored session by itself when
a token renewal fails with an error it does not class as retryable, and it classes a rate limit that way
(auth-js 2.112, `_callRefreshToken`; its retryable list is network failures, 500 to 504 and 520 to 530). An
empty store therefore does not prove the session is gone. Two pieces make it prove that:

- `src/auth/authFetch.ts`, the `fetch` the auth client is created with: an answer to a token renewal that is
  neither a success nor a definitive refusal by the shared `isDefinitiveRefusal` is handed on as a 503, so the
  client keeps the session and tries again later. Sign-in and every other call pass through unchanged.
- With that, the client's `SIGNED_OUT` event means a definitive refusal or a sign-out, and it runs `wipe()`.
  `checkSession` after a 401 ends the session the same way, so it needs no wipe of its own.

A start that finds no stored session and a leftover database file also runs `wipe()`.

Sign-out and a definitive refusal are the only database resets in this change. A later reset for another reason
(a schema change) uses `signOut()`'s drain and count, which is #1238's rule "upload the queue before a local
database reset".

React reads the start through one provider in `src/app/_layout.tsx`: `PowerSyncContext` from `@powersync/react`
for the status hook, and `buildCollections`' result in a context for `useLiveQuery`.

Reads are synced streams only: every auto-subscribed stream, as the PWA. There is no server read and no remote
function. Writes are the `ascents.create` and `ascents.delete` mutators through the queue. No schema changes.

Not carried over from the PWA, on purpose: tab locks and `storeBlocked` (one process), marker watches and
`refreshReads` (no server reads yet), the refusal list (no screen shows it yet; refusals are still written to
`write_outcomes` by the shared uploader), stream confirmation for "none" claims (decided with the first screen
that claims "none").

### 6. The temporary sign-in

`src/auth/session.ts` is Supabase's documented `LargeSecureStore`: the session AES-encrypted in AsyncStorage, its
key in `expo-secure-store`, both removed by `wipe()`. `src/auth/signIn.ts` signs in with
`supabase.auth.signInWithPassword`, the password normalised to NFC, and on an invalid-credentials answer once
more as entered.

`src/auth/guard.ts` decides what a start shows, from the session store itself and not from the auth client, so
an expired token without a connection changes nothing:

- a stored session that decrypts: the app, started for that session's account;
- nothing stored: sign-in (and the leftover sweep of decision 5);
- a store that cannot be read right now (the key store throws): a "try again" line, and nothing is removed.

`src/temp/signin/` is one screen with an email field, a password field and an error line, plus a sign-out
button with the "changes not uploaded" question as a stock `Alert`, which the debug screen and the blocking
update notice both show. An unconfirmed address shows a line that says to finish in the PWA. A session whose
account has no `users` row once the `essentials` stream has synced is signed out again with the same line; those
flows are #1274's.

Android's `allowBackup` is off in `app.config.ts`, so the account's database cannot return from a device backup
after a sign-out.

### 7. The update levers

`src/update/notice.ts` is pure: given the build's version, the synced `app_versions` row and the minimum version
of a refusal received since the app started, it answers `none`, `optional` or `required`, using the shared
comparison. `required` when the build is below the row's `required` or below the refusal's minimum; the refusal
is kept in memory, so it holds until the app is closed whatever the row says, and a start with a lowered
`required` begins clean. The row is read with a watched query, so a change that arrives while the app is open
shows at once.

`src/temp/update/` renders it with React Native's `Modal`: a dismissable sheet for `optional` (dismissal kept
in memory, so it returns on the next start) and a full-screen modal for `required` with no way to close it
(hardware back does nothing) and one control, the sign-out button of decision 6, so a held device can still be
signed out and cleared. Both name the store only in text; store links come with #1302. The copy is new keys in
the shared catalogue, in English and German; the temporary screens read the English values from the catalogue's
JSON, through a new `./messages/*` export, until #1301 brings the language runtime.

The held write needs no code here beyond calling `resume()` (decision 5): the shared uploader keeps it queued.

### 8. The early run

`src/temp/debug/` is the screen a signed-in person lands on. Its rules are in `measure.ts` (pure: named marks in,
durations and a pass or miss against each bar out), `soak.ts` (pure: a log of status samples in, gaps, restarts
and reconnects out) and `soloRoutes.ts` (pure: which routes the test ascent may use). The screen shows the
numbers and shares them as text. It is a developer's tool that no tester sees and #1150 deletes, so its labels
are English literals, not catalogue keys.

| Number         | How it is taken                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Cold start     | From process start (React Native's startup timing) to the first non-empty result of the map's place query (`MAP_SQL`), on a store that is already synced. A second mark records the first result of one collection-backed query (the routes of the first area), the path the non-map screens use. Median of 5 launches from a killed app.                                                                                                                                                                                                                                                                                            |
| First sync     | On a fresh install, from `connect` to each stream priority's first sync and to the full first sync, read from the sync status. Median of 3, the app's data cleared between runs. The account is a member of the largest region by route count, and `facts.md` records the row counts synced, so the number answers the bar's "biggest region".                                                                                                                                                                                                                                                                                       |
| Offline ascent | In airplane mode the screen logs one ascent through `enqueue` and the shared `ascents.create` entry. It offers only routes of regions whose synced `region_members` rows are the signed-in account's alone, and none until the stream that carries the other members has synced. After reconnecting, the ascent's row holds the server's id and no write is queued. The screen's delete removes only the ascent it logged, through `ascents.delete`, and the run does so within 15 minutes of the arrival, while the server still deletes it outright (it does so for an ascent under 15 minutes old whose event nobody reacted to). |
| Soak           | One hour on screen with the display kept awake, with the app sent to the background and back at least 5 times, once for more than 10 minutes. A counter kept in storage shows process starts, the status is sampled every 10 s. Pass: one process start, every return shows a newer sync within 30 s.                                                                                                                                                                                                                                                                                                                                |

All four run on a Release build with production's addresses and a production account. This is an exception to
`add-native-app`'s decision 20, which keeps `rocks.grnyte.dev` on a developer's stack: these builds are
installed by cable on the team's own devices, never distributed, and call only the authentication service's
password sign-in, the sync service and `/api/sync/mutate`, none of which checks the app ID.

The debug screen has a transport switch that reconnects, so one build measures both. A screen recording of one
cold start checks that the startup timing agrees with what the eye sees, within 0.2 s. Results go to this
change's `facts.md`, without account names or region names.

### 9. Transport

The default `connectionMethod` is one constant in `src/sync/start.ts`; the debug switch overrides it for a run.
First sync and cold start are measured on both transports, then the constant is set: the transport with the
lower median first sync, unless the other is within 10% and the first one stalled or dropped during the runs.
The soak runs on the chosen one. The constant, the numbers and the date are recorded beside it in one line.

### 10. Tooling

- Tests: vitest in Node for every plain `.ts` rule (`npm run test:run -w @grnyte/native`), using
  `@powersync/node` for the start and the sender as the shared library's queue tests do. Stryker config beside
  the other two packages'. No component test runner, no Maestro.
- Typecheck: `tsc --noEmit` as the package's `check` script, so the root `npm run check` covers it.
- ESLint: the root config gains a block for `apps/native/**/*.{ts,tsx}` with `eslint-plugin-react-hooks`; the
  generated `ios/`, `android/` and `.expo/` are ignored there and in prettier.
- fallow: `apps/native/src/app/**`, `app.config.ts` and `metro.config.js` become entries, and
  `@op-engineering/op-sqlite` goes to `ignoreDependencies` as a native peer no file imports.
- CI runs the web, root and shared tests by name; the app's tests join CI with #1303.
- Devices: Android through `adb` from the session. An iPhone build needs an Apple ID in Xcode and may need its
  install command run by the person, since the sandbox does not reach connected Apple devices.

## Where the tests sit

Tests go through each module's exported interface with fakes only at the edges the app does not own: `fetch`,
the two stores under the session, the app-state source, the clock and the database factory. The auth client in
the wipe tests is the real one over a fake `fetch`, because a hand-written fake kept a session the real client
drops.

| Interface                                                   | Catches                                                              | Misses                                           |
| ----------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------ |
| `belowVersion`, `checkSession`, `buildCollections` (shared) | a rule changing as it moves                                          | nothing new; the PWA's own tests still run       |
| `session`, `signIn`, `guard`, `authFetch`                   | plaintext storage, the retry rule, what a start shows, lost sessions | the real key store and keyboard on a device      |
| `send`                                                      | headers, timeout, one renewal, another account's token               | the real server's answers                        |
| `start`, `stop`, `signOut`, `wipe` on `@powersync/node`     | data left behind, writes lost, the reconnect rule                    | op-sqlite and the native transport               |
| `notice`                                                    | which notice shows, a stale row against a refusal                    | how the modal looks and blocks                   |
| `measure`, `soak`, `soloRoutes`                             | wrong medians and verdicts, a test ascent in a shared region         | whether the marks are placed at the right moment |

What the tests miss is what the simulator and device tasks check (3.5, 4.6, 5.2, 6.4 to 6.6, group 7). The
temporary screens have no tests of their own.

## Risks / Trade-offs

- [Metro cannot resolve the library's `#` imports] → decision 2's third step is a resolver that needs no library
  change; if even that fails, the library's internal imports become relative in their own change.
- [op-sqlite, the Beta SQLite collection and SDK 58 do not work together] → group 1 ends with a Release build
  that opens the database and runs one collection query on both platforms, before anything else is built. A
  failure stops the change with the evidence, and the read layer goes back to the person.
- [Two engine starts drift] → the app's start uses the shared uploader, schema, session check and collection
  builder, so what can drift is connection handling only. The extraction is recorded as follow-up work.
- [The early run flatters] → Release builds, production data, both read paths, and the bars unchanged. Marker
  drawing is named as not measured, in `facts.md` and on #1150.
- [A test ascent in production] → logged in a region with one member and deleted by the same screen; the run's
  notes record that the delete arrived.
- [The web deploy installs React Native] → `npm ci` is timed from a clean tree on this branch and on
  `develop`; above one extra minute, the web project's install is narrowed to its workspace
  (`apps/web/vercel.json`) in this change. The first preview deploy of the pull request confirms it.
- [A second `react` through Storybook] → the root override and `npm ls react` in group 1.
- [Temporary code outlives its issue] → one folder per removing issue, a note on #1274, #1270 and #1150 naming
  the folder to delete, and no import from `src/temp/` outside `src/app/`.
- [Checkpoint requests are alpha] → already the PWA's choice; the app follows it so a write can wait for its own
  result the same way.

## Migration Plan

Nothing deploys to users. The web changes are the three moves of decision 4 with unchanged behaviour and ship with any
release.
Rollback is reverting the PR. The app is installed by cable on the team's own devices only.

## Open Questions

- Whether the real update notice links to the store or opens it in place: #1302 and #1270.
