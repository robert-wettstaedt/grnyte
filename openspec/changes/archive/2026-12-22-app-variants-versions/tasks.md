# Tasks

## 1. Server: app IDs from configuration

- [x] 1.1 Remove `APP_SCHEME_RETURN` and `APP_RETURNS`; the handoff builds the return from the app ID.
- [x] 1.2 Tests first, for one and two IDs: the link files, the audience of native Apple sign-in, Confirm with
      Apple (audience, and `client_id` of the code exchange and revoke) and Apple's notifications, and
      `oauth/start` refusing `rocks.grnyte.dev` by default.
- [x] 1.3 `APP_BUNDLE_IDS` read in one place; every reader of `APP_BUNDLE_ID` except the default moves to it.
- [x] 1.4 `oauth/start` takes an optional `appId`; `v1.contract.json` widens.
- [x] 1.5 `.env.example`, `deployment/SECRETS.md`, `deployment/README.md` and `CONTEXT.md` name the setting.

## 2. App: variants and version numbers

- [x] 2.1 Tests first for the variant, the server tie and the version numbers.
- [x] 2.2 `app.config.ts` reads `APP_VARIANT`, `APP_VERSION_TAG` and `APP_BUILD_NUMBER`; one icon per variant.
- [x] 2.3 A prebuild with a sample tag and build number writes them into both generated projects.
- [x] 2.4 Both variants install side by side on an iPhone Simulator and an Android phone.

## 3. Checks

- [x] 3.1 Prettier, eslint, the matching tests, typecheck, `lint:duplication`, `lint:unused`.

## Discovered

The checks this change could not drive moved to the issues that bring what they need, as apply notes in
`add-native-app`: the developer stack's registration (#1273), sign-in in "grnyte dev" (#1275), Confirm with Apple
and a tapped content link (#1276), and the release workflow's variables with the first production build (#1304).
