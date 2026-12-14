# Tasks

This change is the plan for the native app epic, #1155. Each task below is one GitHub issue; the
issue holds the detailed steps and their checks, and `/start-issue <n>` creates its worktree and a
small change for it that cites this plan. A task is done when its issue is closed. Order and
prerequisites are the issues' "blocked by" links; #1146 and #1147 come first.

## 1. Shared library (sub-issues of #1146)

- [ ] 1.1 #1261 Shared library: map rules, polyline codec, layer URLs and camera rules
- [ ] 1.2 #1262 Shared library: topo path model and push contract
- [ ] 1.3 #1263 Shared library: uploader, queue and upload limits
- [ ] 1.4 #1300 Shared library: messages and formatting helpers
  - Apply note (P55): moving `messages/` and `project.inlang` also updates what names their path: AGENTS.md (the i18n lines), `package.json`'s `machine-translate --project project.inlang` script and the `add-i18n-keys` skill.

## 2. App shell (#1257)

- [x] 2.1 #1264 Map sheet prototype
- [ ] 2.2 #1265 Theme and colours
- [ ] 2.3 #1266 Window size and app config
- [ ] 2.4 #1267 Tabs on iOS
- [ ] 2.5 #1255 Android tab bar: pill and rail
- [ ] 2.6 #1268 Stack pages and the Android header
- [ ] 2.7 #1269 Forms: modal presentation and unsaved-changes guard
- [ ] 2.8 #1270 Overlays: toast, confirm dialog and status pill
- [ ] 2.9 #1271 Settings: entry, screen and languages
- [ ] 2.10 #1272 Map sheet and side panel

## 3. Sign-in (#1144)

- [ ] 3.1 #1273 Native sign-in: outside setup
- [ ] 3.2 #1274 Native sign-in: password, code and profile flows on device
- [ ] 3.3 #1275 Native sign-in: Google and Apple through the browser handoff
- [ ] 3.4 #1276 Native sign-in: re-auth, sign-out and app links on device
- [ ] 3.5 #1277 Confirm with Apple on Android

## 4. Push (#1258)

- [ ] 4.1 #1278 Push: device token table and app routes
- [ ] 4.2 #1279 Push: APNs sender
- [ ] 4.3 #1280 Push: FCM sender
- [ ] 4.4 #1281 Push: fan-out, digest, cron and secrets
- [ ] 4.5 #1282 Push in the app: registration and sign-out
- [ ] 4.6 #1283 Push in the app: Android channels and the test notification
- [ ] 4.7 #1284 Push in the app: inbox, opening a notification and badge
- [ ] 4.8 #1285 Background sending, refusal notification and reminder

## 5. Map (#1259)

- [ ] 5.1 #1286 Map: base map, tiles, dark mode and directions
- [ ] 5.2 #1287 Map: markers and grade donuts
- [ ] 5.3 #1288 Map: region layers
- [ ] 5.4 #1289 Map: camera rules, filters and search
- [ ] 5.5 #1290 Map: location and heading
- [ ] 5.6 #1291 Map: place details from the map
- [ ] 5.7 #1292 Map: long-press create

## 6. Images and video (#1260)

- [ ] 6.1 #1293 Images: Bearer access on /image
- [ ] 6.2 #1294 Images: viewing and the sign-out wipe
- [ ] 6.3 #1295 Media viewer: immersive mode and video controls
- [ ] 6.4 #1296 Uploads: picking originals and iOS background uploads
- [ ] 6.5 #1297 Uploads: Android upload module
- [ ] 6.6 #1298 Topo viewer

## 7. Outside the native app

- [ ] 7.1 #1256 Split the email and notification language from the UI language (web; before the
  first native build reaches testers outside the team)

## 8. Foundations (#1299)

- [ ] 8.1 #1301 App language and Intl polyfills
- [ ] 8.2 #1302 App variants and version numbers
  - Apply note (P56): the development variant is a development client that loads JS from a link; never distribute it, and keep the test that prod's default `APP_BUNDLE_IDS` refuses `rocks.grnyte.dev`.
  - Apply note (P66): take the `client_id` for Confirm with Apple from the verified token's `aud`, checked against `APP_BUNDLE_IDS`; `app_auth_flows` has no app ID column and needs none.
  - Apply note (P67): the maintainer steps also create the Apple App ID `rocks.grnyte.dev` with Sign in with Apple grouped under `rocks.grnyte`, Associated Domains and Push; F3.1 sets the development variant's scheme to `rocks.grnyte.dev`; the `oauth/start` start requirement in the native-handoff delta lists the optional app ID with the unknown-ID refusal; CONTEXT.md's return channel entry names `<appId>:/auth`; the app-links requirement on web credentials allows every configured app ID.
- [ ] 8.3 #1303 App checks on pull requests
- [ ] 8.4 #1304 Release workflow: signing, upload and source maps
  - Apply note (P57): a re-run reuses `github.run_number`, which the stores refuse as a repeated build number, so derive it from the run number and attempt; a manual start takes the tag as an input, since the version and the release for the maps come from it; add the `xcodebuild -exportArchive` step before the TestFlight upload.
- [ ] 8.5 #1305 Update readiness: expo-updates and the no-update endpoint
  - Apply note (P58): sign the fixed "no update" answer once, offline, and serve that constant, so the signing key never sits on the server; record the endpoint in AGENTS.md's deploy-skew list as called by native builds.
- [ ] 8.6 #1306 Error ingest in the Sentry format
  - Apply note (P59): the native SDKs gzip envelopes; apply the size cap to the decompressed bytes, read as a stream, with a gzip-bomb test.
  - Apply note (P60): copy only named fields into `navigator` (never `device.name`, often a person's name); keep event ids, timestamps and memory addresses out of the folding key, or a crash loop never folds.
  - Apply note (P61): the DSN's path ends in `/envelope/`; SvelteKit's trailing-slash redirect must not apply there, since a native client may not follow a 308 on a POST. Breadcrumbs are off (`maxBreadcrumbs: 0`) or dropped before storing. Keep the crawler filter of `errors.server.ts` and fill `pathname` from the event where it has one. Record the route in AGENTS.md's deploy-skew list as called by native builds.
  - Apply note (P68): AGENTS.md has no route list. Record the first and last build that call the ingest and the update check in a comment on each route (as the `V1` entries do), and note in AGENTS.md's deploy-skew rule that these two routes take no `X-App-Version`, since native crash reports are sent by the native SDK.
- [ ] 8.7 #1307 Error reporting in the app and readable stack traces
- [ ] 8.8 #1308 PWA: send errors in the Sentry format
- [ ] 8.9 #1309 Content links: where a link lands in the app
  - Apply note (P62): F10.5's on-device check of a listed region page, and the check that a non-place page opens on the tab showing, belong to the first changes that build those screens; #1309 verifies them with sample lists and tests.
  - Apply note (P69): "whose path is in the link list" means the link files' list; an https grnyte link the running build has no page for goes to the browser-tab requirement, and only scheme links are ignored. #1309's "Done when" excludes the scenario moved to a later screen change (P62).
- [ ] 8.10 #1310 Store accounts: Play Console and App Store Connect
- [ ] 8.11 #1311 Demo region and review account
- [ ] 8.12 #1312 Store listings and the closed test
  - Apply note (P63): this build reaches testers outside the team, so it freezes the `/api/app/v1` shapes (AGENTS.md deploy-skew rule) and needs #1256 shipped first (task 7.1).
- [ ] 8.13 #1313 Play production access and the first store release

## 9. Open planning items

- [x] 9.1 Plan review of this merged change (`/grnyte:review-loop plan add-native-app`), after #1264
  has decided the map sheet. Verify `review.md` says clean.
