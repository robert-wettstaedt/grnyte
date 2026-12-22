## 1. Remove first

- [x] 1.1 Delete the debug screen's "Allow notifications" button and its import, and the two notes that say the
      permission waits for this issue (`src/sync/native.ts`, `apps/native/AGENTS.md`).
- [x] 1.2 `src/sync/native.ts` builds the app API client once and hands it to the flows and to push.

## 2. Rules, test first (vitest in Node, each seen red)

- [x] 2.1 `src/push/push.ts`, state: a permission not asked yet is `prompt`, a refused one that cannot be asked
      again is `denied`, a granted one `granted`, a token the push service does not give `unavailable`.
- [x] 2.2 Registration: with the permission and a session, `sync` posts the installation id, token, transport,
      platform, app version, app ID and (APNs only) the environment with the Bearer, and stores the token only
      once the server took it. The installation id is made once and kept.
- [x] 2.2a A token is owed as a pending unregister from the moment its registration is sent, so a registration whose
      answer was lost is still undone by a sign-out. A token the system announces is registered as handed over, and one
      equal to the last read is ignored.
- [x] 2.3 Nothing is asked of the push service or sent without the permission, and nothing is sent without a
      session.
- [x] 2.4 A second `sync` in the same session sends nothing; a new session or a rotated token sends again.
- [x] 2.5 `enable` asks the system once and registers when allowed; a refusal stores nothing.
- [x] 2.6 `leave` moves the registered token to the pending unregisters before any request, sends it by token
      without a Bearer and drops it once taken. Offline it stays and the next `flush` or `sync` sends it.
- [x] 2.7 A pending unregister goes before a registration, and a registration of the same token drops it.
- [x] 2.8 The soft ask's dismissal is stored on the device.
- [x] 2.9 `app.config.ts`: `extra.apnsEnvironment` is `production` for the production variant and `sandbox`
      otherwise; the Firebase file is set only when the environment names one.

## 3. The card

- [x] 3.1 `push_deniedBodyApp`, `push_openSettings` and `push_unavailable` in both message files.
- [x] 3.2 `src/push/PushSetup.tsx` with a story per state: ask (plain and dismissible), off, unavailable.
- [x] 3.3 Wire it: the device side in `src/sync/native.ts`, registration when the signed-in app shows and on a
      new session, the card on the temporary profile page.

## 4. Verify

- [x] 4.1 Sweep over the touched paths: prettier, eslint, vitest, typecheck, `expo export` for both platforms,
      `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 4.2 Compare with the PWA again and list every difference as fixed, on purpose or open.
- [x] 4.3 Drive the issue's checks on the iOS Simulator, light and dark.
- [x] 4.4 Drive the issue's checks on an Android phone: without Firebase's file it shows the note and registers nothing.

## Discovered

- [later] #1440 Registration with real Apple and Firebase credentials, and a phone without Play services on a build
  that carries Firebase's file.
