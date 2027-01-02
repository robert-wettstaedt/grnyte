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
- [x] 2.7 #1269 Forms: modal presentation and unsaved-changes guard
- [ ] 2.8 #1270 Overlays: toast, confirm dialog and status pill
- [ ] 2.9 #1271 Settings: entry, screen and languages
- [ ] 2.10 #1272 Map sheet and side panel

## 3. Sign-in (#1144)

- [ ] 3.1 #1273 Native sign-in: outside setup
  - Apply note (#1302): the setup also registers the development app on the developer's stack, as `deployment/README.md` lists: the Apple App ID `rocks.grnyte.dev`, the stack's GoTrue Apple client IDs, a second Android app in Firebase, and `APP_BUNDLE_IDS` in the web app's `.env`.
- [x] 3.2 #1274 Native sign-in: password, code and profile flows on device
- [ ] 3.3 #1275 Native sign-in: Google and Apple through the browser handoff
  - Apply note (#1302): on Android the app sends its own ID as `appId` on `oauth/start`, or the return goes to `rocks.grnyte:/auth`. Drive Apple sign-in and Google sign-in in "grnyte dev" against a developer's stack that lists both IDs.
- [ ] 3.4 #1276 Native sign-in: re-auth, sign-out and app links on device
  - Apply note (#1302): drive Confirm with Apple and a tapped content link in "grnyte dev" against a developer's stack that lists both IDs.
- [ ] 3.5 #1277 Confirm with Apple on Android

## 4. Push (#1258)

- [ ] 4.1 #1278 Push: device token table and app routes
- [ ] 4.2 #1279 Push: APNs sender
- [ ] 4.3 #1280 Push: FCM sender
- [ ] 4.4 #1281 Push: fan-out, digest, cron and secrets
- [x] 4.5 #1282 Push in the app: registration and sign-out
  - Apply note (#1278): the server drops a registration once its session is gone, so the app registers again whenever it stores a new session, not only after sign-in. A password change and a confirmed email change in the app both replace the calling session. Verify a test notification still arrives after each.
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
- [x] 6.2 #1294 Images: viewing and the sign-out wipe
- [ ] 6.3 #1295 Media viewer: video controls
- [ ] 6.3b #2006 Media viewer: hide the system bars with the controls
- [ ] 6.4 #1296 Uploads: picking originals and iOS background uploads
- [ ] 6.5 #1297 Uploads: Android upload module
- [ ] 6.6 #1298 Topo viewer

## 7. Outside the native app

- [ ] 7.1 #1256 Split the email and notification language from the UI language (web; before the
      first native build reaches testers outside the team)
- [ ] 7.2 #1339 PWA skeletons shaped like their content, as decision 28 does for the app (it lists the pages and splits into one pull request per page). Check per page: no
      layout shift when data lands, at 375x667 and 1280x800.

## 8. Foundations (#1299)

- [x] 8.1 #1301 App language and Intl polyfills
  - Apply note (#1374): the emoji check itself already passed in Release builds on both platforms. Once the app can react, save an emoji reaction on an iPhone and an Android phone.
- [x] 8.2 #1302 App variants and version numbers
  - Apply note (P56): the development variant is a development client that loads JS from a link; never distribute it, and keep the test that prod's default `APP_BUNDLE_IDS` refuses `rocks.grnyte.dev`.
  - Apply note (P66): take the `client_id` for Confirm with Apple from the verified token's `aud`, checked against `APP_BUNDLE_IDS`; `app_auth_flows` has no app ID column and needs none.
  - Apply note (P67): the maintainer steps also create the Apple App ID `rocks.grnyte.dev` with Sign in with Apple grouped under `rocks.grnyte`, Associated Domains and Push; F3.1 sets the development variant's scheme to `rocks.grnyte.dev`; the `oauth/start` start requirement in the native-handoff delta lists the optional app ID with the unknown-ID refusal; CONTEXT.md's return channel entry names `<appId>:/auth`; the app-links requirement on web credentials allows every configured app ID.
- [ ] 8.3 #1303 App checks on pull requests
- [ ] 8.4 #1304 Release workflow: signing, upload and source maps
  - Apply note (P57): a re-run reuses `github.run_number`, which the stores refuse as a repeated build number, so derive it from the run number and attempt; a manual start takes the tag as an input, since the version and the release for the maps come from it; add the `xcodebuild -exportArchive` step before the TestFlight upload.
  - Apply note (#1302): set `APP_VARIANT=production`, `APP_VERSION_TAG`, `APP_BUILD_NUMBER` and the prod `EXPO_PUBLIC_*` values for the whole build, the prebuild and the bundle step included; `app.config.ts` refuses production against another origin. The first production build is also the check that it reaches prod.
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
- [x] 9.2 Post the planning notes on their issues: #1298 (Gesture Handler 3 needs
      `InterceptingGestureDetector` with `VirtualGestureDetector` inside SVG), #1290 (check Android 17's
      location button policy and whether `expo-location` supports it; unverified), and the
      `Stack.Toolbar.View` accessibility crash (decision 26) on #1268.
- [x] 9.3 Keep the shell prototype: `prototypes/mobile-shell/` (commit `c52b1065`), outside the
      root tooling.
- [x] 9.4 Create the issues of section 10 under #1314 (#1322 to #1338) and 7.2 (#1339), with their
      blocked-by links and roadmap dates.
- [x] 9.5 Plan review of the guidebook additions (`/grnyte:review-loop plan add-native-app`).

## 10. Guidebook screens (#1314)

Sub-issues of #1314; each issue holds its steps and checks, and its blocked-by links name the
issues below by number. Each ports from the shell
prototype, `prototypes/mobile-shell/` at commit `c52b1065`, where the design says "Proven in the
prototype"; prototype paths below are relative to it. App paths are under the app package #1146
creates (`app/`). A screen issue is done by design decision 38; an issue that moves PWA code into
the shared library also runs the AGENTS.md sweep (prettier, eslint, the matching vitest project,
typecheck, `lint:duplication`, `lint:unused`, `lint:health`, and driving the PWA at 375x667 and 1280x800 where a
page imports the moved code). Every screen issue adds its own strings to the shared catalogue in
English and German (decision 19, after #1300) and records itself as the first native reader of the
tables and the mutator it uses (AGENTS.md deploy-skew rule).

- [x] 10.1 #1322 Icons (decision 25). Create: the library's icon list, `app/` `Icon` and `nativeIcon`, the
      app's Lucide map and the generator script. Modify: `apps/web/src/lib/components/display/visual/Icon/icons.ts` and
      `Icon.svelte` (typed against the list), AGENTS.md's icon line. Check: the type check fails for a
      name missing from either map; the PWA sweep; a device screenshot of a symbol, a fallback and an
      active state on each platform.
- [ ] 10.2 #1323 Loading placeholders (decision 28). Create: `app/` section, row, text and image
      placeholders. Check: a test that a placeholder and its loaded section have the same height; reduced
      motion stops the pulse; VoiceOver and TalkBack hear one announcement.
  - Apply note: an image without stored width and height (`schema.ts` allows null) reserves a fixed
    4:3 box.
- [ ] 10.3 #1324 Sibling pill (decision 26). Done: `toSheetNav` and the query-phase helpers are in
      `packages/shared/src/navigation/siblings.ts` and `packages/shared/src/sync/phase.ts`; the bar is
      `apps/native/src/siblings/SiblingPill.tsx`, with its parts in `*.android.tsx` for Android. Port:
      `src/app/explore/place/bar/[mode].tsx` (the lift by the sheet's hidden part, and hiding while it is dragged). Check:
      the Maestro flow steps next and back on both platforms; the accessibility tree lists Previous,
      position, Next and the primary action; the pill hides at the smallest height.
      The route page's placement is 10.17.
  - Apply note: a step mounts a new screen, and with it a new bar, whose siblings start unanswered. Tap Next twice
    quickly on the first screen that has a real query: the bar must not leave and come back, nor lose the second tap.
- [x] 10.4 #1325 Action row and more menu by role (decision 27). Done: the permission helpers are in
      `packages/shared/src/entities/<domain>/<name>/permissions.ts`. Create: `app/` `ActionRow`, `MoreMenu`. Check: a test per role and screen against
      decision 27's table.
- [ ] 10.5 #1326 Gaps for later screens (decision 32). Done: `app/` `notYet` and its union, and the refusal as
      `scripts/ci/native-gaps.mjs`. Left: the step that runs it for a production release, in
      `.github/workflows/release-app.yml` once #1304 creates it. Check: the type check fails when a name is removed
      while still used; a production run refuses while a name remains and a tester run does not.
- [x] 10.6 #1327 Markdown (decision 30). Done: the plugins and the pure reference helpers moved to
      `packages/shared/src/markdown/`. Create: the app's reference resolver over PowerSync and the
      tree renderer. Port: `src/shell/mdProbe/`, `src/app/explore/place/md.tsx`. Check: the PWA's
      `markdown.test.ts` passes from the library; the prototype's 10 samples render alike; a
      resolver test over the phases: still loading emits nothing for a missing id, answered gives "not
      found", partial, error or unavailable gives "unavailable", a found id gives its name; the same check on
      Android.
- [ ] 10.7 #1328 Topo thumbnails (decision 31; after #1298's drawing component). Create: `app/`
      `TopoThumbnail`. Check: a thumbnail and the viewer drawn from the same topo match in a screenshot.
- [ ] 10.8 #1329 Area and sector screen (decisions 33, 37). Create: the `app/` route. Blocked by 10.1 to
      10.7, 10.14, 10.15 and #1289 (map filter). Check: decision 38.
- [ ] 10.9 #1330 Block screen. Blocked as 10.8. Check: decision 38.
- [x] 10.10 #1331 Parking screen: a parking spot in the place sheet, with its coordinates to copy (`native-parking-page`). `/parking`
      is in `APP_LINK_PREFIXES`; opening such a link, the Android intent filters included, is in #1309, deleting a spot in #1557
      and its Maestro flow in #1558.
- [ ] 10.11 #1332 All routes of an area: FlashList, search, sort and filter per platform (decisions 29,
      36). Port: `src/shell/routesProbe/`, `src/app/explore/place/routes.tsx`, `src/shell/listProbe/`.
      Blocked by 10.1, 10.2, 10.4, 10.7, 10.15 and #1289 (the filter screen). Check: decision 38, the
      2,000-route measurement, and an iPhone run. Search uses `matchesText` from the library.
- [ ] 10.12 #1333 Route page. Create: the route screen in a group shared by the tab stacks (decision 24).
      Blocked by 10.1 to 10.7, 10.14, 10.15, #1294 and #1295 (media). Check: decision 38, including a
      route link opened while Feed shows.
- [ ] 10.13 #1334 Route ascents list. Create: the ascents screen in the same shared group as the route
      (decision 24). Blocked by 10.1, 10.2, 10.4, 10.5 and 10.6. Check: decision 38, including a link
      opened while Feed shows.
- [ ] 10.14 #1335 Save, share and directions handoffs (decision 34). Create: `app/` handoff helpers.
      Check: on each platform, share sends the link, directions opens Apple Maps or the Android chooser,
      save works offline and uploads later. Left: see a queued save reach the server from each platform.
- [x] 10.15 #1336 Distance line (decision 35). Blocked by #1290. Check: no prompt on open; "Show distance"
      asks; denied and approximate show nothing.
  - Apply note: a last known position older than 10 minutes counts as none, so the line shows
    "Show distance" again instead of a stale distance.
- [x] 10.16 #1337 Copy shared by the building blocks: the pill's position ("3 of 12"), "Show distance", the
      not-built-yet notice and the placeholders' loading announcement, in `en.json` and `de.json` of the
      shared catalogue. Check: a test that both catalogues hold the same keys (`machine-translate` only fills
      gaps, it reports nothing); both languages on a device, in the issues whose screens show a text.
- [x] 10.17 #1338 Route page placement (decision 26, review D11 and D14). Modify: the iOS tabs component
      (#1267): `NativeTabs.BottomAccessory` set by the route page on focus and cleared on blur, and
      `minimizeBehavior` `onScrollDown` only while it shows; the Android tab bar (#1255): hidden on the
      route page with the floating toolbar in its place; the expanded-width placements. Port:
      `src/shell/RouteAccessory.tsx`, `src/shell/StockTabs.tsx`, `src/app/explore/route/[id].tsx`.
      Blocked by #1267, #1255, 10.3 and 10.12 (the route page it attaches to). Check: VoiceOver
      reaches the accessory's controls in both placements; the compact form fits both chevrons and the
      primary action beside the minimized bar; the feed keeps its full bar after a route page; the
      iOS placements on an iPad and on a large iPhone in landscape, and the Android rail
      placement, on devices.
  - Apply note: on a top tab bar the page-bottom bar is capped at decision 17's readable width.
