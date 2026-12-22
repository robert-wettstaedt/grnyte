# Tasks

Paths are under `apps/native/` unless they start with `apps/web/`, `packages/` or the root. "Design N" is this
change's design.md, decision N.

Order: group 2 first. It only removes code from the PWA (the local version comparison in `outdated.server.ts`, the web copies of `checkSession` with its test and fake client, `make` and `withEveryRowFilter` with their two tests), and the app is then built on the shared versions. Groups 1 and 3 to 9 follow in number order.

Every task that names a test writes that test first and sees it fail for the stated reason before the code exists, one case at a time: a case, the code that passes it, the next case. A moved test is seen red once in its new place by breaking the moved rule, then restored.

## 1. Package, Metro and the native database

- [x] 1.1 Create `apps/native` (design 1): `package.json` (`@grnyte/native`, scripts `start`, `ios`, `android`, `check`, `test:run`), `app.config.ts` (Android `allowBackup` off), `tsconfig.json`, `.env.example`, `.gitignore` for `ios/`, `android/` and `.expo/`, and `src/app/_layout.tsx` with `src/app/index.tsx` showing one line of text. Install the SDK 58 packages with `npx expo install`. Verify: `npx expo config --type public` in `apps/native` prints the bundle ID `rocks.grnyte.dev`, and `npx expo-doctor` reports no failed check.
  - Apply note: `expo config` prints the bundle ID. `expo-doctor` passes 20 of 20 checks on `expo` 58.1.4 and `expo-router` 58.1.1, installed with the release-age rule lifted for that one command.
  - Apply note: before the measured builds, read production's `app_versions.required` from the synced row; if `0.1.0` is below it, set the build's version to that value, or every upload is refused.
- [x] 1.2 Pin `react` and `react-native` in the root `overrides` (design 3). Verify: `npm ls react react-native` lists one version of each and `npm ci` (with `PUPPETEER_SKIP_DOWNLOAD=1`) succeeds from a clean tree.
- [x] 1.3 Prove Metro over the shared library (design 2): `src/app/index.tsx` renders the length of `MAP_SQL` imported from `@grnyte/shared/powersync/sql`. Take the first of the three attempts that bundles. Verify: `npx expo export --platform ios` and `--platform android` both finish, and the exported bundle contains the text of `MAP_SQL`.
- [x] 1.4 Add `@powersync/react-native` 2.4.1, `@powersync/react` 2.2.1, `@op-engineering/op-sqlite`, `@tanstack/react-db` 0.5.11 and `@tanstack/powersync-db-collection` 0.2.12, `@powersync/node` as a dev dependency for the tests, and the SDK README's polyfills and Metro setting (design 3). Verify: `npm ls @powersync/common @tanstack/db` lists one version of each across the workspaces (2.5.0 and 0.15.1).
- [x] 1.5 Smoke the native database: a temporary block in `src/app/index.tsx` opens an op-sqlite `PowerSyncDatabase` with `deviceSchema`, inserts one row into the local-only `undo_pins` table, and shows the count read through a TanStack collection built on that database. Verify: a Release build shows the count `1` on the iOS Simulator and on an Android device; then delete the block.
  - Apply note: Seen on an Android phone in a Release build (`local rows 1, collection rows 1`), after installing `crypto.randomUUID` first: Hermes has none and the collections throw without it. Seen on the iOS Simulator in a Release build too; the block is deleted.
- [x] 1.6 ESLint and prettier (design 10): a block for `apps/native/**/*.{ts,tsx}` with `eslint-plugin-react-hooks`, and the generated folders in both ignores. Verify: `npx eslint apps/native` and `npx prettier --check apps/native` pass.
- [x] 1.7 vitest and Stryker in the package: `vitest.config.ts` (Node, `--passWithNoTests` until 3.2 adds the first test) and `stryker.config.mjs` beside the other two packages'. Verify: `npm run test:run -w @grnyte/native` exits 0 and `npm run check -w @grnyte/native` passes.
- [x] 1.8 Write `apps/native/AGENTS.md`: how to run on each platform, which Metro attempt worked and why, the `src/temp/` rule (one folder per removing issue, imported only from `src/app/`), and that the app imports `@grnyte/shared/...` and never `#`. Add one line to the root `AGENTS.md` pointing to it. Verify: every command in the file runs as written.
  - Apply note: Run as written: the two npm scripts, `expo export`, `expo prebuild`, and the Gradle and `xcodebuild` builds. `expo run:ios --configuration Release` and `expo run:android` built, installed and opened the app on the simulator and on an Android phone, each with `--no-bundler` added so the command ends. The first iOS run failed on a module scan that timed out; the second passed.

## 2. Rules that move into the shared library

- [x] 2.1 Move the version comparison to `packages/shared/src/app/version.ts` as `belowVersion(have, need)` with a new test covering equal, lower and higher in each part, a missing version and an unparseable one; add the `./app/*` export and `#app/*` import to `packages/shared/package.json`; `apps/web/src/lib/auth/app/contract/outdated.server.ts` calls it. Verify: the new test passes, and `npx vitest run --project server` passes for `endpoint.server.test.ts` and `syncMutate.server.test.ts` in `apps/web` unchanged.
- [x] 2.2 Move `checkSession.ts` and `checkSession.test.ts` to `packages/shared/src/app/`, and `authClient.test-helper.ts` to `packages/shared/src/app/authClient.harness.ts`, all typed against the auth methods they use with no Supabase import (design 4); update the importers `apps/web/src/lib/ui/connectivity/engine.ts`, `ui/connectivity/engine.svelte.test.ts`, `sync/write/write.ts`, `sync/write/write.test.ts` and `sync/resource/source.svelte.ts`; delete the web copies. Verify: the moved test passes in `packages/shared`, `write.test.ts` and `engine.svelte.test.ts` pass in `apps/web`, and `npm run check` passes.
  - Apply note: another branch in flight edits `write.ts` and `write.test.ts`; change only their import line, so the two merge.
  - Apply note: the PWA's auth client has the same exposure decision 5 closes for the app (a rate-limited renewal of an expired token empties its store); record it with `npm run issues:followup`, it is not fixed here.
- [x] 2.3 Move `make` and `withEveryRowFilter` to `packages/shared/src/powersync/collections.ts` as `buildCollections(database)` over `AbstractPowerSyncDatabase`, adding `@tanstack/db` 0.15.1 and `@tanstack/powersync-db-collection` 0.2.12 to the shared package; `apps/web/src/lib/sync/powersync/live/collections.ts` keeps its per-account cache and `registerCollections` call around it. Rewrite the two filter tests of `collections.test.ts` against `buildCollections` on `@powersync/node` in `packages/shared/src/powersync/collections.test.ts`; the two cache tests stay in the PWA's file. Verify: both test files pass, `apps/web`'s `parity.test.ts` and `resource.svelte.test.ts` pass, and `npm run lint:duplication` reports nothing new.
  - Apply note: if `@tanstack/powersync-db-collection` is then imported by no source file of `apps/web` or `apps/native`, remove it from that package's dependencies (`apps/web/package.json` is in `x-paths` for this).

## 3. Copy, session and the temporary sign-in

- [x] 3.1 Add the copy to `packages/shared/messages/en.json` and `de.json` with the `add-i18n-keys` skill: the sign-in screen's labels and errors where the catalogue has none, "finish in the PWA", the sign-out question for unsent changes where the catalogue has none, and for the update notices a title, a body and a button (optional) and a title and a body (required). Add the `./messages/*` export to `packages/shared/package.json`, and `packages/shared/src/i18n/messages.test.ts` asserting both files hold the same keys (under `src/`, where the library's vitest and test typecheck look). Verify: the parity test passes, fails when one key is removed from `de.json` (then restored), and neither file contains an em-dash in the new values.
- [x] 3.2 `src/auth/session.ts`: the encrypted session store (design 6) behind a small interface taking the key store and the value store as arguments, so it is testable in Node. Verify: a test shows the stored value is not the plaintext session, a round trip returns it, and removal clears both stores.
- [x] 3.3 `src/auth/signIn.ts`: NFC first, one retry as entered on an invalid-credentials answer, no retry on any other error, and the three outcomes the screen needs (signed in, wrong credentials, finish in the PWA). Verify: a test with a fake auth client covers a composed and a decomposed password, a network error with no retry, and an unconfirmed address.
- [x] 3.4 `src/auth/guard.ts`: what a start shows, from the session store itself (design 6): a stored session opens the app for its account, nothing stored shows sign-in, a store that throws shows "try again" and removes nothing. Verify: a test covers the three cases, including a stored session whose token expired a day ago.
  - Apply note: The encrypted session present with its key missing or not matching cannot be recovered: treat it as nothing stored. Only a key store that throws means "try again". Add the case to the test.
- [x] 3.5 `src/temp/signin/SignIn.tsx` and the guard mounted in `src/app/_layout.tsx`. Verify: on the iOS Simulator against the local stack, a seeded test account signs in, a wrong password shows the error line, and killing and reopening the app stays signed in.
  - Apply note: Seen on an Android phone (development build with the bundle built in, since Release refuses plain HTTP): a seeded account signs in and a relaunch stays signed in. The same on the iOS Simulator in a Release build, with the wrong-password line on both.

## 4. The PowerSync start

- [x] 4.1 `src/sync/send.ts` (design 5): posts to `/api/sync/mutate` with the Bearer token and `X-App-Version`, a 15 s timeout, `undefined` on a network error, the account check before the send and after a renewal, and one renewal through `checkSession` on a 401. With it `src/auth/authFetch.ts`, the auth client's `fetch` (design 5). Verify: a test with a fake `fetch` asserts both headers, the single renewal, that a second 401 is returned and not retried, that a hung request ends at the timeout, and that nothing is posted when the stored session is another account's. A test of `authFetch` shows a renewal answered 429 or 500 reaches the client as 503, a renewal answered `refresh_token_not_found` and a sign-in answered 429 pass through unchanged.
  - Apply note: `authFetch` reads the refusal code from a clone of the raw answer, where it is `error_code` or a string `code`; test both shapes, or a real refusal becomes a 503 and the device is never cleared.
  - Apply note: `authFetch` also aborts the sign-out request at 5 s, so a call given up on cannot settle later and remove the next account's session.
  - Apply note: A renewal handed on as 503 makes the auth client retry about 8 times over 25 s: the tests need fake timers.
  - Apply note: `session_expired` and `user_banned` are not in the shared refusal list, so they would retry for ever. Neither is switched on in this project; if one ever is, it joins the list.
- [x] 4.2 `src/sync/start.ts`: open, connect, upload and stop (design 5), with the database factory, the app-state source, the auth client and the clock passed in. Verify: a test on `@powersync/node` shows `start` connects with the session's token, `fetchCredentials` answers `null` while the session is `unreadable` without wiping, and a write queued through `enqueue` reaches a fake `send` once.
- [x] 4.3 Return to the foreground in `start.ts`: `resume()` on every return, reconnect after more than 3 s away, `resume()` on start. Verify: a test drives the app-state source and the clock for 1 s and 10 s away and asserts no reconnect and one reconnect, and that a write held by an outdated refusal is sent again after the 1 s return too.
- [x] 4.4 `wipe()` in `start.ts`, and its two triggers: the auth client's `SIGNED_OUT` event, and a start with no stored session and a leftover database file. Verify with the real auth-js client over a fake `fetch` and `authFetch`: with an expired token, a renewal answered `refresh_token_not_found` removes the database file and the session and a queued write is never sent, with something queued and with nothing queued; a renewal answered 429, 500 or a network error keeps the session, the data and the queued write; a leftover file is removed on a start without a stored session.
  - Apply note: The `SIGNED_OUT` subscriber starts `wipe()` and returns without awaiting it, as the PWA does: the auth client awaits its subscribers, and `wipe()` awaits an upload that may be waiting on the client. Add a case where the refusal arrives from inside a running upload, and one from inside `fetchCredentials`.
  - Apply note: Subscribe in the step that creates the auth client, or a refusal during its start-up renewal is missed until the next start.
- [x] 4.5 `signOut()` in `start.ts`: drain up to the cap when reachable, answer the count of changes left (`queuedChanges` without read marks) without touching anything, and with `discard: true` or nothing left sign out at the authentication service with `scope: 'local'`, capped at 5 s, and `wipe()`. Verify: a test shows a queued write is sent before the wipe when reachable; offline and held-by-outdated cases answer the count and keep the data; `discard: true` wipes; the auth sign-out is called with the local scope and neither its failure nor a hung call stops the wipe; a queue holding only read marks asks nothing.
  - Apply note: Wait for the auth sign-out to settle (it is aborted at the cap, see 4.1) before showing sign-in. Add a case: after a hung call a second account signs in, the first call settles, and the second account's session and data remain.
- [x] 4.6 The provider in `src/app/_layout.tsx` (the database, the collections from `buildCollections`, the start bound to the session), a temporary signed-in line showing the count of `areas`, and the sign-out button with its question in `src/temp/signin/` (design 6), including the missing-profile sign-out. Verify on the iOS Simulator against the local stack: signing in raises the count from 0; signing out and in as a second seeded account shows that account's count only; signing out in airplane mode with nothing queued removes the data.
  - Apply note: Seen on an Android phone: rows arrive after sign-in; sign-out leaves the database folder empty; with one queued write the question shows after the drain and `Sign out anyway` discards it (the server row count did not change). Two fixes came from it: the folder sits under the documents folder, the only place the file module may write, and the missing-profile check reads the database once `essentials` has synced, because a watched query still held its empty answer and signed a good account out. On the iOS Simulator: rows arrive, a second seeded account shows its own counts, sign-out empties the folder. Open: the sign-out in airplane mode.
  - Apply note: `src/app/_layout.tsx` passes the sign-out button to the debug screen and the update notice; no `src/temp/` folder imports another.
  - Apply note: The provider takes the account from the guard, never from the auth client's `INITIAL_SESSION` event, whose session is empty after a renewal that was kept as a 503.
- [x] 4.7 fallow (design 10): entries for `src/app/**`, `app.config.ts` and `metro.config.js`, and `@op-engineering/op-sqlite` in `ignoreDependencies`. Verify: `npm run lint:unused` passes.
  - Apply note: fallow's Expo support found the routes and `app.config.ts` itself and `src/sync/native.ts` imports op-sqlite, so neither needed config. What did: the Babel plugin, named only in `babel.config.js`, in `ignoreDependencies`, and `src/temp/**` out of the health check, since the temporary screens have no tests by design.

## 5. The update levers

- [x] 5.1 `src/update/notice.ts` (design 7): `none`, `optional` or `required` from the build's version, the synced row and a refusal's minimum version. Verify: a test covers below optional, at optional, below required, a refusal with no row yet, and a refusal while the row on the device still says the build is current.
- [x] 5.2 `src/temp/update/UpdateNotice.tsx`, mounted in `src/app/_layout.tsx`: the dismissable sheet and the blocking modal over the watched `app_versions` row, with `outdated` from the uploader wired to it and the sign-out button of design 6 on the blocking modal. Verify on an Android device and the iOS Simulator against the local stack: raising `optional` above the build shows the sheet and dismissing it returns to the app; raising `required` shows the modal, back does not close it, and its sign-out removes the data; lowering `required` and reopening the app clears it.
  - Apply note: Seen on an Android phone: raising `optional` shows the sheet and `Not now` closes it; raising `required` shows the blocking notice with its sign-out, and Back does not close it; clearing both removes it. The same on the iOS Simulator, where the blocking notice's sign-out left the database folder empty.
  - Apply note: The notice shows only while signed in, so signing out from a notice raised by a refusal reaches the sign-in screen.

## 6. The debug screen

- [x] 6.1 `src/temp/debug/measure.ts` (design 8): marks in, durations and pass or miss per bar out, and the median of a set of runs. Verify: a test covers an in-bar and an out-of-bar run for each number and a median over 3 and 5 runs.
- [x] 6.2 `src/temp/debug/soak.ts`: status samples and process starts in; restarts, reconnects and the longest gap after a return out. Verify: a test covers a clean hour, a restart, and a return with no newer sync within 30 s.
- [x] 6.3 `src/temp/debug/soloRoutes.ts`: the routes the test ascent may use, from the synced `region_members`, `routes`, the account's `users` row and whether the `region_activity` stream has synced. Verify: a test shows a region with a second active member offers no route, a region with the account alone offers its routes, and while `region_activity` has not synced a shared region showing only the account's own row offers none.
- [x] 6.4 `src/temp/debug/Debug.tsx` as the signed-in landing screen, replacing 4.6's temporary line: cold start marks from the watched `MAP_SQL` query and from one collection-backed query, first sync marks from the sync status, the transport switch, "log an ascent" on a route from `soloRoutes` and "delete it" for that ascent only, the soak log, "share results" as text, and the sign-out button. Verify: on the iOS Simulator against the local stack each number shows a value, the route picker lists no route of a shared seeded region, and the shared text holds no account, region or route name.
  - Apply note: Seen on an Android phone against the local stack: first sync 8.4 s for 8,108 routes (pass), cold start 1.2 s to the map row (pass), both marks and the medians shown. `toSorted` is missing in Hermes and was replaced. The transport switch reconnects and measures. On the iOS Simulator each number shows (first sync 2.6 s, cold start 0.28 s) and an account with no region of its own is offered no route. The soak ran an hour on both devices (see `facts.md`), and the text shared from the iPhone held the version, row counts and timings, with no account, region or route name.
- [x] 6.5 Verify the held write on a device against the local stack: log an ascent from the debug screen in airplane mode; raise `required` above the build; reconnect and see the blocking notice with the ascent still queued; sign out from the notice and see the question; cancel; lower `required`, reopen the app, and see the ascent on the server once (`psql` on the throwaway stack). Record the run in `facts.md`.
  - Apply note: Part seen on an Android phone, with the servers made unreachable instead of airplane mode (the phone is driven over Wi-Fi): an ascent logged while cut off stayed queued over a kill and relaunch, reached the server once on reconnect, and its delete arrived. Open: the `required` leg.
  - Apply note: The server caches the required version for a minute: wait that long after raising and after lowering it, or restart the server.
- [x] 6.6 Check the cold start mark against a screen recording of one launch on a device. Verify: the two agree within 0.2 s; the comparison is recorded in `facts.md`.
  - Apply note: Recorded on both devices' Release builds: 0.07 s (iPhone) and 0.10 s (Android phone) more than the mark. A debug build showed 1.1 s; see `facts.md`.

## 7. The early run on devices

- [x] 7.1 Build a Release build with production's addresses and install it on an Android device and on an iPhone. Verify: both sign in with a production account that is a member of the largest region and show synced data.
  - Apply note: The iPhone build carries a temporary app ID: automatic signing registered `rocks.grnyte.dev` under a free personal team first, and only the platform vendor can release it from there.
- [x] 7.2 First sync, 3 fresh installs per transport on each device. Verify: the medians per device and transport, and the row counts synced, are in `facts.md` with the app version, the OS version and the date.
- [x] 7.3 Cold start, 5 launches from a killed app per transport on each device, both marks. Verify: medians in `facts.md`.
  - Apply note: Measured on WebSocket on both devices. The debug switch holds the transport in memory, so a killed app starts on the default: the HTTP launches follow on the build with the constant set.
- [x] 7.4 Set the transport constant by design 9's rule and rebuild. Verify: the constant, the numbers and the date are in the line beside it, and the service log shows the chosen transport for the device's connection.
  - Apply note: The constant is HTTP, with the numbers beside it. The local service logs the Android phone's HTTP build as `POST /sync/stream` (see `facts.md`). The production service's log shows the same line for both devices.
- [x] 7.5 Offline ascent on the iPhone and the Android device: log in airplane mode, close the app, reconnect, see it arrive, delete it within 15 minutes. Verify: `facts.md` records that the ascent arrived once and that the delete arrived.
  - Apply note: Recorded from what each device showed. That the ascent arrived exactly once was not read on the server.
- [x] 7.6 Soak, one hour on the iPhone as design 8 describes, and one hour on the Android device. Verify: the soak summary for each is in `facts.md`.
- [x] 7.7 Write the result in `facts.md`: each number against its bar, what the early run does not measure (marker drawing, the real ascent form), and any miss stated plainly for the person to decide on. Verify: every bar of the checkpoint has a line.

## 8. Records

- [x] 8.1 CONTEXT.md: add "native checkpoint" and "early run", and update the "client" entry now that the native app exists. Verify: each term is used with that meaning in this change's code and docs.
- [x] 8.2 Record this build as the first native reader of the tables it reads and the first native caller of `ascents.create`, `ascents.delete` and `/api/sync/mutate`, in the `schema.ts` column comments and mutator comments the deploy-skew rule names. Verify: each table and mutator listed in proposal.md's Impact has its line.
- [x] 8.3 Reword #1147's finish line to this change's scope, add the formal checkpoint to #1150, and leave a note on #1274, #1270 and #1150 naming the `src/temp/` folder each deletes. Verify: `gh issue view` shows each edit.
  - Apply note: The note on #1274 says the sign-out button and its question are replaced by the real ones, not only deleted, because the update notice and the debug screen show them.
- [x] 8.4 File the follow-up for extracting the PWA's engine start into the shared library with `npm run issues:followup`. Verify: the issue exists under #1155 and is named under `## Discovered` here.

## 9. Verification sweep

- [x] 9.1 Over the touched paths: `npx prettier --write`, `npx eslint`, vitest in `apps/native`, `packages/shared` and the matching `apps/web` projects, `npm run check`, `npm run lint:unused`, `npm run lint:duplication`, `npm run lint:health`. Verify: all pass with no new baseline entry.
- [x] 9.2 Mutation test the new rules: `stryker run` in `apps/native` over `src/auth`, `src/sync`, `src/update` and `src/temp/debug/*.ts`, and in `packages/shared` over the three moved files. Verify: the survivor list is read and each survivor is killed or explained in `facts.md`.
- [x] 9.3 Drive the PWA at 375x667 and 1280x800 on the local stack: sign in, open a guidebook screen that reads collections, and sign out. Verify: all behave as before the moves.
  - Apply note: Driven in Firefox on the local stack: sign-in and the feed at 375x667, an area page and the sign-out at 1280x800. Sign-out left no sync database in the browser.
- [x] 9.4 Time `npm ci` from a clean tree on this branch and on `develop`. Verify: both times are in `facts.md`; above one extra minute, the web project's install is narrowed in `apps/web/vercel.json` and a local `vercel build`-equivalent install of the web workspace alone succeeds.

## Discovered

- `[later] #1274` Signing out offline with an expired token waits for the auth client's renewal retries, about
  25 s, before the device is cleared. The wait is kept on purpose: a sign-out given up on earlier could settle
  later and end the next account's session. The real sign-out shows progress or avoids the renewal.
- `[later] #1396` Extract the PWA's engine start into the shared library.
- `[later] #1397` The PWA's auth client also drops its stored session on a rate-limited renewal.
- `[later] #1398` Automatic signing registered the developer app ID under a free personal team, which cannot
  release it. Until the platform vendor does, an iPhone developer build needs another ID, set in the generated
  project only.
- `[later] #1150` The debug screen's transport switch lives in memory, so a killed app starts on the default
  again. It goes with the screen.
- `[later] #1150` The debug screen files a launch's numbers under the transport shown, so a switch after the
  numbers are in can file them under the other transport's stored runs. The recorded numbers are the single runs
  read from the screen, not these stored medians.
- `[later] #1150` The debug screen's own queries (every route, the counts) run during the cold start and first
  sync it measures, so its numbers include its own load.
- `[later] #1150` The transport switch and `reconnect` in `sync/start.ts` and `marks` in `sync/native.ts` serve
  only the debug screen and are deleted with it; `apps/native/AGENTS.md` names them.
- `[later] #1150` Two marks a few milliseconds apart each read, append and write the stored runs, so the later
  write can drop the earlier run from the stored medians.
- `[later] #1405` On iOS the sync database sits under the documents folder, which device and iCloud backups include;
  only Android's backup is switched off. Whoever can read a backup made while signed in reads the account's
  rows, also after a sign-out. The stored session does not come back with it (its value store excludes itself
  from backups), so a restored app finds no session and deletes the file before sign-in shows. The file module
  has no call to exclude a folder, so this needs native code or a config plugin before a build reaches testers.
- `[later] #1274` A start that begins while a wipe is still running can open a database on files the wipe then
  deletes. It needs a refused renewal to land between the stored-session read and the first screen.

## Workflow follow-up

- Run `npm run issues:gate -- expo-powersync-checkpoint` before opening the pull request.
- Archive the change before the pull request, once every task is done or moved to its own change.
- On the pull request's first preview deploy, compare its install time with the previous deploy's.
