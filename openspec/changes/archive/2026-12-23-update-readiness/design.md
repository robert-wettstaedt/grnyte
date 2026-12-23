# Design

The frame is decision 22 of `add-native-app`. This file holds what it left open.

## 1. The answer

`GET /api/updates` returns the protocol's `noUpdateAvailable` directive as a multipart answer, with its signature.
It reads nothing: no session, no table, no request header.

- It lives outside `/api/app/`, whose endpoints speak JSON, carry `X-App-Version` and refuse outdated builds. The
  client of `expo-updates` does none of that.
- The client sends a random ID of the install (`EAS-Client-ID`), the ID of the bundle it runs and, after a crash, up to
  1024 characters of its text (`Expo-Fatal-Error`). None is read or stored.

An empty 204 would mean the same to both clients and needs no signature. The signed answer is kept because it
proves on every start that the certificate in the build and the key belong together. A build in the store with the
wrong certificate could never be repaired from afar.

## 2. The key

`apps/native/scripts/updates-key.mjs` makes the key pair, the certificate (20 years) and the signed answer in one go,
and writes the private key only to the file it is told. The answer never changes, so it is signed once and committed
(`answer.json`): the key is never on the server.

The maintainer made the key and keeps it in their password vault. Only publishing an update needs it, no build does.

The certificate file ends in `.crt`: agents may not read `.pem` files here, and the tests need this one.

## 3. The app

Only config: `expo-updates` starts itself in native code, so no JavaScript imports it. The server is the one the
build talks to, as with every other request. Debug builds load from Metro and never ask.

The runtime version is the fingerprint of the native code and config. Version and build number are not in it, so one
update can reach several store builds. The certificate's content is not in it either, only its path and key ID: a
new key therefore needs a new `keyid`, and the endpoint then answers old builds under the old one.

The edits `app.config.ts` makes to native files are not in the fingerprint either (`apps/native/AGENTS.md`). In a published update
`Constants.expoConfig` is the update's, so publishing must set the version, which `X-App-Version` reports.

## Test-first seams

- `updates.server.test.ts`: the answer as a client reads it, and its signature against the certificate in the app.
- `app.config.test.ts`: the settings, and the key ID against the signed answer.
- What the client makes of each answer is seen in Release builds. No Node test shows it.

## Removed first

Nothing: no code did any of this before.
