# App variants and version numbers

## Why

The native app builds as `rocks.grnyte.dev` only, with a fixed version, and the server names `rocks.grnyte` alone.
A production build needs its own ID and a version the stores accept, and the development app must be able to sign
in against a developer's stack without prod ever naming it. The design is decision 20 of `add-native-app`.

## What changes

- `apps/native/app.config.ts` reads `APP_VARIANT`: `production` is `rocks.grnyte` ("grnyte"), anything unset is
  `rocks.grnyte.dev` ("grnyte dev"), each with its own icon and scheme. Production builds only against the prod
  origin and the development app never against it.
- The version comes from `APP_VERSION_TAG` (`app-v<major>.<minor>.<patch>`), the build number from
  `APP_BUILD_NUMBER`. A local build has neither.
- The server's app IDs come from `APP_BUNDLE_IDS` (default `rocks.grnyte`): the link files, the Apple audience
  checks for native sign-in, Confirm with Apple and Apple's notifications, and the Android return of
  `oauth/start`, which gains an optional `appId`.

Touches: `apps/native/app.config.ts`, module `auth/app` (`contract`, `identity`), `auth/oauth/providers`
(`appleSignInEvents.server.ts`), `v1.contract.json`.

## Client-breaking

None. `oauth/start` widens by an optional field, and a build that sends none returns to `rocks.grnyte` as before.
`APP_SCHEME_RETURN` and `APP_RETURNS` had no caller outside the handoff.
