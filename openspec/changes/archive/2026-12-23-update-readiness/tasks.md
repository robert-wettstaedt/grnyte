# Tasks

## 1. Protocol check

- [x] 1.1 Give an iOS Release build every kind of answer (signed, unsigned, forged, 204, 500, none) and record what
      the client makes of each.
  - Apply note: signed and 204 are "nothing new", without an error. Unsigned and forged are refused, 500 and no
    server are a logged error. Every start ran the embedded bundle. The client prepared it in 17 to 36 ms, the longest
    with a server that never answered.

## 2. Endpoint

- [x] 2.1 Write `updates.server.test.ts` and see it red.
- [x] 2.2 Create `apps/native/scripts/updates-key.mjs`, the certificate and `/api/updates`.

## 3. App

- [x] 3.1 Extend `app.config.test.ts` for the settings, and see it red.
- [x] 3.2 Add `expo-updates` and its settings to `app.config.ts`. Verify the generated `Expo.plist`.
- [x] 3.3 Record the endpoint in `AGENTS.md` and the key, the fingerprint and the build facts in `apps/native/AGENTS.md`.

## 4. Verify

- [x] 4.1 iPhone and Android phone, Release: `Updates.isEnabled` is true, a check reports nothing new, and a start
      without a network or with a silent server is no slower.
  - Apply note: on Android the client was ready in 14 ms with a silent server, 17 ms with a forged answer and 68 ms on the
    first start after the install. Both phones opened the app without a server, in dark mode.
  - Apply note: the iPhone was a simulator. German is not switchable until the language runtime (#1301); no copy
    changes here.
- [x] 4.2 The sweep over the touched paths: prettier, eslint, tests, typecheck, `lint:duplication`, `lint:unused`,
      `lint:health`.

## Discovered

- [x] [you] Make the real key with `node apps/native/scripts/updates-key.mjs <key file>`, store it in Bitwarden and
      delete the file.
