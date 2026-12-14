# Design

## Context

See proposal.md for why. The facts that shape the approach:

- The web map is OpenLayers on OSM raster tiles, built only through `createBaseMap`
  (`src/lib/map/base.svelte.ts`). Markers are canvas-drawn tiers switched by zoom
  (`src/lib/map/layers.svelte.ts`, `types.ts`), fed by PowerSync SQL (`MAP_SQL`, `AREA_MAP_SQL` in
  `src/lib/powersync/sql.ts`) over the priority-1 `map` stream. Region layers are WMS or
  `{bbox-epsg-3857}` templates in `regions.settings.mapLayers`; WMS URLs are built by OpenLayers'
  `TileWMS` from the layer's params, templates by `bboxTileUrl` (`layers.svelte.ts`) and `fillBbox`
  (`src/lib/entities/region/settings.ts`). The polyline codec (`src/lib/map/polyline.ts`) wraps
  OpenLayers' `Polyline` format.
- Push is Web Push only: `push_subscriptions` (endpoint, p256dh, auth), sent by
  `src/lib/entities/notification/push.server.ts` from the 5-minute cron
  (`src/routes/api/tasks/notifications/+server.ts`) through `directed.server.ts`,
  `digestRun.server.ts` and `adminAlert.server.ts`. The cron gates on `isPushConfigured()` (VAPID
  only). The digest picks its recipients from `push_subscriptions` joined to `user_settings`. The
  payload contract is `push.ts` (`title`, `tag`, `body`, `pathname`, `badge`); deep links come from
  `pathnameFor` in `dispatch.ts`; which switch gates a directed type is `TRAITS.push` in
  `sourceType.ts` (`directed`, `comments`, `reactions`), and the digest is gated by the `ascents`,
  `community` and `guidebook edits` switches. Dead endpoints are deleted on 403, 404 and 410.
  `sendTestPush` (`notifications.remote.ts`) sends to one web endpoint and reports its result.
- `/image/*` (`src/routes/image/[...resourcePath]/+server.ts`) authorizes from `locals.userRegions`,
  which the auth hook (`src/lib/hooks/auth.server.ts`) fills from the cookie session only. The app API
  (`/api/app/`) is Bearer-only and cookie-blind. The PWA's `wipeDeviceData` (`src/lib/state/pwa/wipe.ts`)
  clears the image cache and local data on every sign-out.
- Bunny's pull zone authorizes every poster, preview and playlist by Referer (`src/lib/videos/bunny.ts`).
- Uploads: staging PUT to Supabase Storage, then `/api/app/v1/uploads/image`; video through
  `uploads/video/start`, TUS to Bunny, then `uploads/video`. The staging cron removes objects older
  than 24 h.
- The native auth contract is built (`add-native-auth-handoff`): `oauth/start`, `oauth/exchange`,
  `reauth/apple/*`, `LargeSecureStore`, `X-App-Version`. The app carrier
  (`src/lib/auth/app/carrier.server.ts`) claims only `signin` and `link` flows and keeps Apple's
  refresh token out of the sealed proof. The web's Apple confirmation (`flow.server.ts`) needs the
  request's own verified token. GoTrue session ids are on the access token (`session_id`), and
  `isSessionLive` (`src/lib/auth/server/session.server.ts`) checks one session in `auth.sessions`.
- The queue's `createUploader` (`src/lib/powersync/queue.ts`) takes `applied`, `entries`, `outdated`
  and `send`; a refusal is written to `write_outcomes` only. `resume()` is #1238's one resend of a
  write held on `app_update_required`, called on start and on return to the foreground.
- Server-only tables (RLS on, no policies, not in the Zero schema) live in `src/lib/db/serverOnly.ts`, which
  `generate:zero` does not read.

**Preconditions.** #1146 creates the monorepo: the PWA, the Expo app package, and a shared library
with the engine-neutral contracts and the PowerSync schema, streams and SQL (its stated scope; this
change adds only what decision 1 lists). #1147 builds the app shell on PowerSync with #1238's native
levers (the update sheet and overlay, `X-App-Version`, `resume()`). Neither exists yet; the app issues are
blocked by #1146 and #1147 (see `tasks.md`).

### The app shell

The native app is an Expo app on PowerSync (#1155). #1146 creates the monorepo and the app package;
#1147 builds the app to its first checkpoint. Decisions 9 to 18 set the frame the map, push, media
and sign-in features sit in.

Facts this design rests on. Expo SDK 58 docs and the platform guidelines were read on 2026-12-14;
the device facts were seen on a Pixel 5 running Android 14.

**Expo SDK 58**
- `expo-router` 58.1, `@expo/ui` 58.1, React Native 0.88.
- `NativeTabs` (`expo-router/native-tabs`), `Stack.Toolbar` and Expo UI's SwiftUI and Jetpack
  Compose layers are stable.
- Expo UI has a universal layer (`List`, `FieldGroup`, `Switch`, `Picker`, `TextInput`, `Button`,
  `BottomSheet`) that renders SwiftUI on iOS and Compose on Android.
- Headless tabs (`expo-router/ui`) are labelled experimental.
- The split view (`expo-router/unstable-split-view`) and the experimental stack are alpha.

**On Android, Expo gives:**
- `NativeTabs` renders Material's bottom navigation: at most 5 tabs, styling props only, no rail at
  any width.
- The router `formSheet` uses Material's `BottomSheetBehavior`, with at most 3 detents. Expo's guide
  says it hosts no native header or nested stack; the prototype found both work (decision 14).
- The standard stack header is the older flat app bar, not a Material 3 top app bar.
- `useMaterialColors({ seedColor })` returns a Material 3 palette as hex values.

**iOS 26 and 27:**
- Headers are transparent Liquid Glass by default.
- Half sheets are inset glass.
- `NativeTabs` shows a top tab bar on iPad and vertical bars on the iPhone Duo's outer display.
- iOS 27's leading sheet placement (`presentationPlacement`) is not exposed by Expo.

**Guidelines**
- HIG Sheets: "The Back button ... isn't intended to dismiss a sheet". The Close button dismisses.
- Android navigation principles: back walks history "in reverse-chronological order", and the app
  adds no Back button of its own.
- NN/g: people confuse Back and X in a sheet, and a control that changes position is harder to learn.
- Material 3: a standard (non-modal) bottom sheet suits "location information over a map". Its width
  is capped at 640 dp, and at expanded widths it can become a side sheet.
- Window size classes (Android): compact under 600 dp wide, expanded from 840 dp, compact height
  under 480 dp.
- Apple: lay out by size class, never by device. The iPhone Duo's inner display is regular in both
  dimensions and ignores orientation locks.

**Device check on the Pixel 5** (prototype in a scratch app outside this repo):
- The headless tabs pill and rail work.
- Content scrolls under the floating pill.
- Pushed pages keep the bar.
- `PlatformColor` references stayed light after a runtime switch to dark; `useMaterialColors` did not.
- `TabList` defaults to a row, so the rail needs an explicit column.
- `Link asChild` and `TabList asChild` reject a style array.

**Reference app.** Another Expo SDK 57 app the team ships (the "reference app" below) already builds
its map page as a router `formSheet` over a map route, its forms as `modal` routes with nested stacks
for multi-step flows, and its platform differences as `.ios.tsx` / `.android.tsx` wrappers. Its
recorded `formSheet` quirks are listed under Risks; nothing else from it is assumed.

**The PWA this maps from:**
- tab bar and rail: `src/lib/components/AppNav/`;
- map sheet: `src/routes/(app)/(shell)/(explore)/Modal/*` and `(map)/+layout.svelte`;
- forms: `src/lib/forms/Form.svelte`;
- overlays: `src/lib/components/Modal/` and `Dialog/`;
- toast: `src/lib/state/toast/`;
- status pill: `src/lib/state/pill.svelte.ts`;
- the settings cog in `src/lib/components/Profile/ProfileHeader.svelte`.

## Goals / Non-Goals

**Goals:**

- The four feature areas of the proposal, in the app, built over the shared library rather than
  beside it: pure logic moves into the library once and both clients import it.
- No server behavior forks for the app beyond what the specs add: the same handlers, the same
  payloads, the same preference switches.
- No dependency on Google Play services except FCM itself.

- One rule for what is native and what is grnyte's own, so screen changes do not each decide it.
- A navigation structure every later screen change slots into without new decisions.
- One adaptive rule for the map surface and the rest, valid on phones, tablets and foldables.
- A sheet built on evidence from a prototype, not on what docs leave unsaid.

- Translations, builds and releases, error reports and content links settled once, before the first
  screen needs them.
- No paid build or update service: everything runs on the maintainer's Mac and GitHub Actions.

**Non-Goals:**

- Porting Svelte components. UI is rebuilt in React Native; only framework-free TypeScript moves.
- The app shell, navigation, PowerSync wiring and the #1238 levers (#1147).

- Building screens beyond the shell and the four feature areas.
- Changing the PWA's shell (the PWA's error reporting moves with decision 23).
- Reads, writes and server calls. Those follow decision 2.
- No schema change, no backfill, no new `/api/app/v1/` route.

- EAS Build, Submit or Update, and any other Expo account service.
- Publishing over-the-air updates (decision 22 only makes v1 ready for them).
- Performance tracing, session tracking and replays; a hosted or self-hosted error tracker.
- iOS builds and Maestro flows in CI.

## Decisions

### 1. Shared logic moves into the library, UI is rebuilt

Moves into the shared library (framework-free, unit-tested once):

- Map: the tier and zoom rules (`types.ts`), `buildGradeDonutSvg`, the pure part of the camera
  ownership rules (`camera.svelte.ts`), and the attribution parser (`$lib/map/attribution`).
- New pure code, since today's versions lean on OpenLayers: a polyline codec with round-trip tests
  against the current `polyline.ts` output, and a region layer URL builder that turns a WMS layer's
  params into a `{bbox-epsg-3857}` template (beside the existing template path), tested against the
  URLs `TileWMS` requests today.
- Topo: the path model (`path.ts`), for the topo viewer.
- Push: the payload contract (`push.ts`), `pathnameFor`, and the channel mapping (decision 4) built
  from `TRAITS.push` in `sourceType.ts` and the digest's switches.
- Sync: `queue.ts`'s `createUploader` and `queueable.ts`, with their `@powersync/web` types replaced by
  the library's own, so the app's connector uses the same queue.
- Uploads: the type and size limits (`upload.ts`).

Where a module mixes runes and logic, the logic is extracted first in the PWA, with its existing
tests, and the PWA imports it back. Alternative rejected: reimplementing in the app, which doubles
every rule and its tests. The `known` fingerprint code moves with the first later change whose
screens save a list (forms, the topo editor), since none of the four areas here does.

### 2. Reads, writes and server calls

- Reads in the app are PowerSync queries over the shared SQL and streams, as in the PWA's PowerSync
  build. A read with no device copy goes through `POST /api/app/v1/read`.
- Writes are the same mutators through `/api/sync/mutate`; queueable ones through the shared
  `createUploader`. The notification switches use the same `updateUserSettings` write the web's
  settings page uses.
- Push registration is not a mutator: `device_push_tokens` is never synced, so there is no
  optimistic row to write. It is `appEndpoint` routes in `v1.contract.json`:
  `POST /api/app/v1/push/register`, `push/unregister`, and `push/test` (a test notification to the
  caller's own installation, the app's twin of the web's per-device `sendTestPush`).
- No new remote functions. The web is unchanged except `/image/*` and the push senders;
  `sendTestPush` keeps sending to the one web endpoint.

### 3. Map: MapLibre React Native

- `@maplibre/maplibre-react-native` 11 (new architecture). One MapLibre style JSON in the app holds
  the OSM raster source; region layers become raster sources at runtime from the shared URL builder,
  since MapLibre fills `{bbox-epsg-3857}` itself, with their opacity, zoom range and bounds.
- A region's admin-written `attributions` never go into a MapLibre source's `attribution` (which is
  rendered as HTML); credits are parsed by the shared attribution parser and shown as text, as on the
  web.
- Markers: one GeoJSON source per tier built from the PowerSync rows; tiers become layer
  `minzoom`/`maxzoom` and filters, labels become symbol layers. The selected block is a filter on a
  top layer.
- Grade donuts: `buildGradeDonutSvg` output is rasterized with Skia and registered as a map image,
  keyed by a hash of the grade summary, cached for the session. Alternative rejected: bucketing
  donuts into a fixed set, which would change what the web shows.
- Dark mode: `raster-brightness-min` and `-max` swapped and `raster-saturation` lowered on the OSM
  layer, matching the web's CSS filter.
- Location: `expo-location`'s new API with its default provider chain (Google Play services, then
  the Android framework), while-in-use only, heading from the compass. The dot and heading cone are
  a GeoJSON point layer fed from it, not MapLibre's own location component, so one source works
  without Play services.
- Long press to create a block or parking spot uses the map's press events. The location picker,
  the parking path editor and the reorder map come with their screens in later changes, over the
  same map; approach paths are drawn here with the shared polyline codec.
- Tile policy (`map/base-tiles`): the app names itself in the User-Agent through MapLibre's network
  configuration (a small config plugin if the library exposes no option); the ambient cache is
  raised to about 200 MB; no offline pack API is used.

### 4. Push: direct to APNs and FCM

- New `apns.server.ts` and `fcm.server.ts` beside `push.server.ts`, under one
  `deliver(recipient, payload)` that fans out to `push_subscriptions` and `device_push_tokens`.
  Directed, digest and admin alerts call `deliver`.
- Configuration per transport: `isPushConfigured()` becomes a per-transport check (VAPID, APNs,
  FCM). The cron sends directed pushes and digests when any transport is configured, and each sender
  skips its rows while its own secret is unset.
- Digest recipients are everyone with a web subscription or an app registration (the union of
  `push_subscriptions` and `device_push_tokens`, still inner-joined to `user_settings`).
- APNs: `node:http2`, one connection per cron run or request, provider JWT signed with `jose`
  (ES256, Key ID, Team ID) and reused for at least 20 and at most 60 minutes per process. Headers:
  `apns-push-type: alert`, `apns-topic` = the row's `bundle_id`, `apns-collapse-id` = the payload tag (hashed if
  over 64 bytes). `aps.badge` carries the unread count. The row's `apns_environment` picks the host.
- FCM v1: `fetch` to `messages:send`, OAuth token from the service account JWT signed with `jose`,
  cached for its lifetime. `android.notification.tag` = tag, `channel_id` = the notification's
  channel, `notification_count` = badge, `data.pathname` for the tap.
- Dead tokens: APNs 410 `Unregistered` and FCM `UNREGISTERED` delete the row in the same send, as
  `push.server.ts` does for Web Push. `BadDeviceToken` is logged with the service and row id only.
- Session end: before sending, the rows of a batch are checked against `auth.sessions` in one query
  (a batched form of `isSessionLive`'s check); rows whose session is gone are deleted and skipped.
  This covers every way a session ends, including sign-outs the app makes directly at GoTrue.
  Alternative rejected: hooking each sign-out path, which misses GoTrue-side endings.
- Registration: the app sends `{ installationId, token, transport, platform, apnsEnvironment,
  appVersion, bundleId }` with its Bearer. `bundleId` must be one of `APP_BUNDLE_IDS` (decision 20),
  else the request is refused. The server upserts on `installation_id`, takes `session_id` from the
  verified token, and first deletes any other row holding the same token, which moves a token to the
  caller. Unregister accepts either the caller's Bearer or, without one, the token itself, so an
  offline sign-out can unregister on the next start.
- `installation_id` is a uuid the app creates on first launch in its own storage, so a reinstall
  starts fresh. `apns_environment` is fixed per build profile at build time.
- Channels (Android), from the shared mapping: `directed`, `reactions`, `comments` (the directed
  switches), `digest` (one digest spans the `ascents`, `community` and `guidebook edits` switches),
  `uploads-sync`, and `admin` for admin alerts. The test push posts to `digest`, as the web's test
  push uses the digest tag. The app creates the channels at start with localized names.
- Channel sync in settings: the screen reads channels and channel groups when it mounts and on every
  return to the foreground. A channel with importance `NONE`, or a blocked group, shows its switches
  (for `digest`, all three) off and disabled, with a note and a button opening
  `android.settings.CHANNEL_NOTIFICATION_SETTINGS` for that channel; the account preference is not
  written while it is off.
- Tap: the shared `pathnameFor` link opens the matching Expo Router route; unknown paths open the
  inbox. The app sets the badge from the local inbox's unread count and clears it on sign-out.
- Without Play services, `getDevicePushTokenAsync` fails; the app records that and shows the
  settings note instead of retrying.

### 5. Notifications the app raises

- Background sending: an `expo-background-task` task drains the queue through `createUploader`;
  the app also drains on the background transition and on start and foreground (with `resume()`).
- Refusal: `createUploader` gains an optional `refused(entry, outcome)` option, called when an intent
  ends refused, beside writing `write_outcomes`. The app passes one that raises an immediate local
  notification when `AppState` is not `active`, in the `uploads-sync` channel, opening the refusal.
  The PWA passes none.
- Reminder: on the background transition with a non-empty queue, the app replaces one scheduled
  notification with a fixed identifier, due in 24 h; a drained queue cancels it.
- Android upload progress comes from the upload module (decision 6).

### 6. Media

- Image access: the auth hook treats a `/image/` request that carries `Authorization: Bearer` like
  the app API (Bearer session, cookie ignored, `userRegions` from the token); without one it stays on
  the cookie path. The handler itself is unchanged.
- Viewing: `expo-image` with disk caching for the 256 and 1024 derivatives and the original on zoom,
  sending the Bearer on `/image/*` and `Referer: <origin>/` on Bunny URLs.
- Sign-out wipe, the app's `wipeDeviceData`: every sign-out clears `expo-image`'s disk and memory
  caches, the upload records and stored TUS resume URLs, the badge and the pending reminder, beside
  #1147's local database reset.
- Video: `expo-video` from the HLS playlist with the Referer header, `nativeControls` off and an
  overlay built to `media/video-controls`. No iframe fallback: a failed stream shows the failed state.
- Immersive viewer instead of system fullscreen: the media viewer is its own full-screen route, and
  hiding the controls also hides the system bars (`expo-status-bar` `setHidden`, the declarative
  `<NavigationBar hidden />` on Android, `autoHideHomeIndicator` on the viewer's stack screen on
  iOS). The viewer route allows every orientation (`orientation` screen option), photos and videos
  alike; the rest of the app keeps its own. `enterFullscreen()` is not used: expo-video and
  react-native-video both show the system's controls in system fullscreen ("native controls are
  always enabled in fullscreen mode"), which would lose speed, stepping and the hide rules.
- Picking: `expo-image-picker` (library and camera) with EXIF kept, the original file and the current
  representation, so HEIC stays HEIC.
- Uploads: a persisted upload record per item (in the app's local store) drives everything; a start
  completes or resumes records (`media/uploads`).
  - iOS photos: `expo-file-system` `File.upload` with the default background session to the staging
    path; finalize via `uploads/image` when the promise resolves or, after a restart, when the record
    finds its staged object.
  - iOS video: `tus-js-client` with its URL storage in the app's store; pauses in the background and
    resumes on return and on start.
  - Android: one custom Expo module runs every upload as a user-initiated data transfer job (Android
    14+) or a WorkManager foreground worker (older), posting the progress notification; photos as one
    request, video over TUS (`tus-android-client`). JS finalizes on completion events or on start.
- Topos: `react-native-svg` paths from the shared path model inside a zoom view built on
  gesture-handler and Reanimated. The topo editor comes in a later change.

### 7. Auth

- `oauth/start` widens with `purpose: 'confirm'` plus `action` and `target` (Bearer caller required,
  Apple only), recorded on the `app_auth_flows` row with the caller and its session.
- The app carrier claims `confirm` flows too. On return it seals the proof with Apple's refresh token
  for a confirm flow only (sign-in and link still drop it) and hands the app its one-time code; it
  grants nothing.
- `oauth/exchange` redeems a confirm code with the PKCE verifier and the app's Bearer: the request's
  own verified token must be the stored caller and session, and only then does it run the web's
  Apple confirmation (`acceptAppleConfirmation`), revoking with the sealed refresh token for account
  deletion and Apple removal. It answers with the confirmed action and target instead of a session.
  Alternative rejected: granting on return in the browser, which has no Bearer there, so the web's
  check always answers expired, and would make the PKCE redemption decorative.
- The reason attestation and Auth Tab are not planned is this change's proposal Non-goals entry; the
  archived risk entry in `add-native-auth-handoff/design.md` stays as written, and the accepted risk
  carries over unchanged.
- Everything else is the existing contract and its device checks (#1274 to #1276).

### 8. Schema

`device_push_tokens` (new, in `src/lib/db/serverOnly.ts`, so `generate:zero` never emits it; drizzle
migration through the pipeline; no backfill, the table starts empty):

- `id`, base fields, `user_fk` and `auth_user_fk` (cascade on delete), `installation_id` uuid unique,
  `transport` (`apns`, `fcm`, room for others), `token` unique, `keys` jsonb null (unused now),
  `apns_environment` null, `bundle_id` (the app ID that registered, decision 20), `platform`, `session_id`, `app_version`, `last_seen_at`.
- RLS on with no policies for `authenticated`: only server handlers touch it, and no client ever
  reads a row. Not in any PowerSync stream (`streams.server.test.ts` asserts that).
- Account deletion removes rows through the cascade; the deletion test gains a row.


### 9. Shell: Three layers: native chrome, Expo UI controls, React Native content

**Native chrome.**
- Stack headers, toolbar buttons (`Stack.Toolbar`), search bars, sheets and modals come from Expo
  Router.
- Menus, context menus, alerts and confirmation dialogs come from Expo UI or the drop-in
  replacements (`@expo/ui/community/*`).

**Settings-type screens** (settings, notification switches, region settings hubs) use the universal
`List` and `FieldGroup`, so iOS renders a SwiftUI Form and Android Material list items from one file.

**Content screens** (feed, entity lists, route detail, profile, stats) are React Native views:
- Expo UI text input needs worklets for controlled input.
- A scroll axis inside a `Host` cannot size to its content.
- Custom rows such as grade badges leave the native context anyway.

**Small controls** inside content (switch, picker, segmented control, date picker, slider) are Expo
UI.

**Alternatives considered:**
- Expo UI for every screen: the text-input and scrolling limits above make it fragile for the feed
  and long lists.
- The reference app's approach, with custom rows and an Expo UI control only at the leaves: settings would look
  custom on both platforms.

### 10. Shell: What grnyte keeps of its look

**Colour**
- One seed, grnyte's violet (`oklch(0.55 0.18 313)`).
- iOS: the tint, so the system colours stay system.
- Android: `seedColor` for `useMaterialColors` and every Compose `Host`, so all surfaces come from
  one generated palette in light and dark. The wallpaper palette is not used: it would make
  grnyte's selected states any colour.
- Colours read in JavaScript come from `useMaterialColors`, never from `PlatformColor` references,
  which kept their light values after a runtime switch to dark on the Pixel.
- Grade colours: the app reads `GRADE_COLORS` and `UNGRADED_COLOR` from
  `src/lib/entities/grade/color.ts`, which moves to the shared library with `buildGradeDonutSvg`
  (#1261). The module gains one dark ungraded value, mirroring
  `--grade-ungraded`'s dark override in `src/grnyte.css`. The PWA's CSS is untouched.
- Ascent-status colours: all four move to the same module as fixed values, identical on both
  platforms and to the web. Flash and repeat are plain values on the web (`--st-flash`,
  `--st-repeat`); redpoint and project are the web's `--color-success-500` and
  `--color-tertiary-500` (`--st-redpoint`, `--st-proj`), resolved once to their values. A status
  colour keeps its meaning across clients, so it does not follow a platform role.

**Type and shape**
- System fonts everywhere: SF Pro on iOS, Roboto on Android.
- Corner radii follow each platform.
- No Space Grotesk.

**Appearance** follows the system. The theme switch is not carried over.

### 11. Shell: Where the platforms differ

Each difference goes in one small wrapper with `.ios.tsx` and `.android.tsx` files behind one
platform-neutral contract, as the reference app does. Call sites never branch on `Platform.OS`.

| Difference | iOS | Android |
|---|---|---|
| Large titles | large title | standard app bar |
| Form close | Cancel | close cross |
| Primary action on a tab root | prominent toolbar button | extended FAB |
| Segmented control | segmented `Picker` | Material tabs or `SegmentedButton` |
| Toast | grnyte toast | snackbar |

### 12. Shell: Tabs

**iOS:** `NativeTabs` with three triggers:
- Explore: SF symbol `map`.
- Feed: SF symbol `newspaper`.
- Profile: the avatar image, falling back to `person.crop.circle`.

No `minimizeBehavior` and no sidebar. The HIG prefers a tab bar for three tabs, and the map tab has
no scroll that could collapse the bar.

**Android:** `expo-router/ui` headless tabs, in one component (`CustomTabs.android.tsx`):
- A floating pill: 64 dp high, inset 16 dp from the sides and 12 dp above the system bar, capped at
  420 dp wide. A `secondaryContainer` indicator sits behind the selected icon and label, on a
  `surfaceContainer` background with an `outlineVariant` hairline.
- From width 840 dp and height 480 dp: a Material navigation rail 96 dp wide on the leading edge.
- One navigator in both shapes, so a resize never remounts the tab stacks.
- Tab roots read the space the floating bar needs from a context (`useBarInset`) and pad their
  scroll content by it.

The PWA's `TabBar.svelte` and `NavRail.svelte` map to this one component. Its breakpoint is 840 dp
instead of the PWA's 768 px, following Material.

**Alternatives considered:**
- `NativeTabs` on Android: stock, but no rail exists at any width. Material asks for a rail from
  840 dp, and a navigator cannot be swapped at a breakpoint without remounting every stack, losing
  the person's place on each fold.
- JS `Tabs` with a custom `tabBar`: the same result, with React Navigation's bar props in the way.

**Risk:** headless tabs are experimental. Keeping the bar in one component limits a breaking change
to one file.

**Profile icon.** On both platforms it comes from the avatar image the session already holds. The
`md` / `sf` person icon is the fallback while it loads and when there is none.

### 13. Shell: Settings

**Entry point**
- A gear in the Profile tab root's toolbar (`Stack.Toolbar placement="right"`) pushes `settings`
  inside the Profile stack.
- It is pinned because it lives in the native header, not in the profile's scroll content, unlike
  the PWA's cog in `ProfileHeader.svelte`.
- Screens whose state depends on a setting link to it directly. The inbox's push state, for
  example, links to notification settings.

**Presentation.** The settings screen and its sub-screens (notifications, sign-in methods, sync) are
pushed inside the Profile stack, with the tab bar. A settings form that changes one value (username,
password, email, feedback, account deletion) is a modal from there (decision 15).

**Content.** Follows the PWA's settings page, minus three items:
- `ThemeSwitch` (the system appearance decides);
- the UI language select: the app's language is the system's per-app language (Android 13+ and
  iOS), read at launch; a row links to that system setting. No in-app UI language switch: Android's
  system dialogs and pickers would need special handling to follow one, and the platforms keep the
  choice in system settings;
- `InstallApp`.

**Email and notification language.** One select writing `user_settings.contact_locale` (the
language grnyte writes to the account in; `src/lib/db/schema.ts`). It reaches what grnyte renders
itself: push notifications and the digest, re-authentication codes and account notices. GoTrue's own
mails (sign-up confirmation, recovery, email change) stay one English template whatever it says
(`src/lib/email/templates.ts`).

Sign-up sets it once from the request's language (`completeProfile` uses `getLocale()`, cookie
then `Accept-Language`). The app has no Paraglide cookie, so every app API call sends the app's
language as `Accept-Language`, which makes a German app's sign-up store `de`.

The PWA today writes it from its UI language picker. Splitting that picker into a UI language
(cookie only) and an email and notification language is a separate web change
(`split-contact-language`). It ships before the first native build reaches testers, so the web
picker no longer overwrites a language chosen in the app.

**Notification settings**
- They gain the link to the system's notification settings: Android's
  `ACTION_APP_NOTIFICATION_SETTINGS` or a channel's settings, iOS's
  `openNotificationSettingsURLString`.
- This is the same link decision 4 uses for a channel turned off in Android settings.

### 14. Shell: Map sheet and panel

**Shape**
- Window narrower than 600 dp and at least 480 dp high: a bottom sheet over the map with three
  detents (title only, half, full):
  - not dismissible by dragging;
  - the map is interactive up to the half detent.
- Every other window: a panel about 380 dp wide on the leading side.
  - Leading because Apple's iOS 27 map example places the detail sheet there to keep the map
    visible, the PWA's desktop already does, and the panel is read before the map.
- The map camera pads by the sheet's height or the panel's width, as `(map)/+layout.svelte` does
  with `sheetTop`.
- The topo viewer (`blocks/[id]/topos/[topoId]`) uses the same component with its image in place of
  the map.

**Header**
- Title, one fact line, and a trailing close button.
- No back button: the HIG separates Back from Close, and NN/g found people confuse the two in a
  sheet.
- No breadcrumb: NN/g finds breadcrumbs on mobile cost more than they help.
- This replaces the PWA's `SheetHeading` (`headerLeft`, subtitle line, title).

**Close** returns to the bare map, as the PWA's `dismiss(exploreReturn)` does, and retires the
place history.

**Back**
- Walks the places opened in the sheet, newest first, then closes it.
- Android: system back through the navigator, one route per place.
- iOS: the swipe-back. Checked on 2026-12-14 for option A in the iOS 27.2 simulator (#1264):
  a stack inside the router `formSheet`, with the header's back button hidden
  (`headerBackVisible: false`), walks back by swiping across the content or from the edge, at
  every height, without moving the sheet; dragging the sheet resizes it without going back.
  Swiping on the first place does nothing; the X closes the sheet, as iOS sheets never close on
  swipe-back.
- Most moves in grnyte go down or up the hierarchy, and the parent row covers up, so losing history
  on iOS costs little.

**Parent row** is the first row of the body: "in *area name*", full height, which opens the parent.
It replaces the PWA's breadcrumb subtitle.

**Show on map.** The body's first action row (the PWA's `ActionBar`, rendered by `AreaActions.svelte`
and `BlockActions.svelte` with the shared `EntityTools.svelte`, whose first tool is
`ShowOnMapButton`) carries the show-on-map action `map/camera-ownership` requires,
visible at every detent above the smallest.

**Camera on back.** Each place keeps the camera it had, and back restores it, as the PWA restores a
history entry's camera from `(map)/+layout.svelte`'s saved view.

**Tab bar.** An open sheet covers the tab bar, as the PWA's sheet does. iOS's form sheet covers the
system tab bar by itself; on Android the pill bar hides while a sheet is open and returns when it
closes. Switching tabs is therefore not offered while a place is open; close returns to the map
with the bar. On wide windows the place opens in the panel beside the map, and the rail stays.

**Siblings.** Previous and next stay. Their placement is decided by the area and block screen
change.

**Implementation: the router `formSheet` (option A) on both platforms,** decided by the prototype
(#1264, 2026-12-17; iOS 27.2 simulator and a Pixel 5 on Android 14, Release builds):
- One `formSheet` route with a stack inside it, one route per place, the header from that stack
  (title and close), `headerBackVisible: false`, three detents, `sheetLargestUndimmedDetentIndex`
  at half, `gestureEnabled: false`.
- Held on both platforms: the map takes taps up to the half detent; the sheet cannot be dragged
  away; a place picked on the map replaces the content; close returns to the bare map; back walks
  the places (iOS swipe-back, Android system back) and then closes; a route page inside the sheet
  stays in it, one on the Explore stack shows above it and back returns to the same sheet; the
  keyboard works with the sheet at full height (at half height it was not tried); `sheetDetentChange` reports `stable` (always on iOS). Rotation keeps the open place
  on iOS. On Android the nested stack and its header work in the sheet, although Expo's modals guide
  says otherwise.
- **Android scrolling needs the reference app's fix:** the sheet's scroll view sets
  `nestedScrollEnabled` and its content is at least one pixel taller than the view. Without it a
  list scrolled to its end stays stuck when scrolled back. Every scrolling body in the sheet uses one
  shared component that does this.
- **Android predictive back stays off** (`android.predictiveBackGestureEnabled: false`): with it on,
  the back key and the back gesture leave the app from inside the sheet instead of walking back.
- Not reached: the keyboard at the half detent on Android, the sheet-to-panel switch on resize (the prototype has no panel), an Android fold
  (an activity restart keeps the status-bar inset but closes the sheet; a real fold should not
  restart, unverified), Liquid Glass (the sheet is opaque with default backgrounds; the place body
  stays opaque anyway, as the reference app's does).
- Option B, Expo UI's SwiftUI `BottomSheet` on iOS, failed: a React Native list inside it does not
  scroll, a route page pushed on the router opens behind it, and its navigation stack brings its own
  back chevron and large title. A single sheet screen keeping its own place list (tried as "A2")
  looked less native on iOS, lost its header on Android and closed when scrolled back.
- The panel on wide windows is a plain React Native view beside the map. Expo exposes no leading
  sheet placement, and a panel is what Material's supporting-pane layout describes.
- **Switching between sheet and panel** (a phone turned, a fold opened): the current place moves
  across and stays open; its back history starts over in the new layout, since the sheet's stack and
  the panel do not share one. Close and the parent row work as before.

**Route pages are pages, not places.** A route opens as a full page pushed on the Explore stack over
the map and its sheet, as the PWA's route page is a page of its own (`(app)/routes/[id]`, outside
the map). Back returns to the sheet as it was. Places in the sheet are areas, blocks and parking
spots.

**The sheet belongs to Explore.** A link or a notification that opens another tab shows that tab
without the sheet; returning to Explore shows the sheet again with its places and height. A link to
a place while the sheet is open opens it in the sheet as the newest place; a link to a page
pushes the page over the sheet.

**iOS closes and reopens the sheet.** The iOS form sheet sits over the whole tab view: probed on
2026-12-17, a switch to Feed from code left the sheet on top of Feed with the tab bar covered, and a
page pushed on the Explore stack showed as a full-height card over the sheet, without tab bar or back
button. So on iOS, before another tab or a full page shows, the app closes the sheet and keeps its
places (the stack's routes) and detent; back from the page, or returning to Explore, presents it
again at the same place and height. The reference app closes and reopens its sheet the same way. On
Android the sheet already behaves this way without closing (probed the same day on a Pixel 5): a
switch to Feed from code shows Feed without the sheet, returning to Explore shows the same place at
the same height, and a pushed page shows above the sheet with the tab bar and a back arrow.

**Alternatives considered:**
- The reference app's X that steps back one place: no guideline supports it, and it repeats the Back-or-X
  confusion.
- A fixed back button over the map: no documented app does it, it is far from the thumb, and NN/g
  warns that floating controls cover content.
- A sheet only one level deep with deeper levels as pages: it loses the map during area-to-block
  browsing, which is the point of Explore.

### 15. Shell: Forms

**Route group.** Every form route lives in a `(modals)` group presented as `modal`.
- iOS: a page sheet.
- Android: a full-screen page.

**Top bar**
- iOS: Cancel leading, Save trailing in `variant="prominent"`.
- Android: a close cross leading, Save as a text action trailing.

These replace `Form.svelte`'s task bar (Cancel chip, title, submit `PageHeaderAction`). `waitFor` and
the fingerprint rules carry over with the form logic in the shared library.

**Multi-step forms** (parking) are a nested stack inside the modal with no `presentation` of its
own, as the reference app's order flow does.

**Unsaved changes.** `usePreventRemove` while the form is dirty, with the platform's confirmation.
On iOS the sheet's swipe-down must also ask. If the prototype shows `usePreventRemove` does not
catch it, `gestureEnabled: false` applies while dirty.

**Full pages, not modals:** sign-in, sign-up, the profile step and the first region. They are
replaced, never stacked.

### 16. Shell: Overlays

| PWA | Native iOS | Native Android |
|---|---|---|
| `MoreMenu` | `Stack.Toolbar.Menu` | toolbar menu (Material) |
| `Dialog` confirm | `Alert`; `ConfirmationDialog` for destructive choices | `AlertDialog` |
| `ShareSheet` | system share sheet | system share sheet |
| Who reacted (`contextGesture`) | `ContextMenu` | `DropdownMenu` |
| Reaction picker | `Popover` from the chip | small modal bottom sheet |
| Filter, event filter | `formSheet`, medium and large | modal bottom sheet |
| Comments | `formSheet`, large | modal bottom sheet |
| Move, merge, similar routes | modal page with search | modal page with search |
| Toast with undo | grnyte toast (glass banner) | `Snackbar` |
| `StatusPill` | grnyte status pill | grnyte status pill |

The toast and the pill are the only custom overlays. The toast keeps the PWA's rules (bottom, at
most 3, 5 s; `src/lib/state/toast/toast.ts`). The pill keeps its 250 ms show delay and 200 ms linger
(`src/lib/components/StatusPill/PillHost.svelte`) and everything screens offer through it on the
web: sync and loading state, the feed's new-activity action (`EventFeed.svelte`), and the map's
loading state and search or filter dismiss (`(map)/+layout.svelte`).

### 17. Shell: Adaptive layout

**Width and height** come from `useWindowDimensions`, through one hook that returns `compact`,
`medium` or `expanded` width and `compact` or `regular` height on Android's breakpoints. Nothing
reads the device model, the idiom or the orientation.

**App config**
- `orientation: default`;
- `ios.supportsTablet: true`;
- no `requireFullScreen` (ignored from iOS 27 anyway);
- Android `minSdkVersion` 33 (Android 13), the first version with a per-app language setting.
  Expo SDK 58 itself supports Android 7.
- `android.predictiveBackGestureEnabled: false` (decision 14).

**Stack pages** keep a readable maximum width, centred.

**Known gaps**
- No list-detail split in v1, because Expo's split view is alpha. Revisit when it is stable.
- Android modal forms stay full screen on wide windows, although Material prefers a dialog there.
- iPhone Duo vertical bars and horizontal safe areas inside scroll views need React Native 0.89,
  which comes after SDK 58. Until then, scroll views pad horizontal insets themselves.

### 18. Shell: Android stack header

The standard stack header stays, with its colours set from the Material palette
(`surfaceContainer` background, `onSurface` title). A Material 3 top app bar only exists in the
alpha `ExperimentalStack`. A custom header would give up the native back behaviour. Revisit when the
experimental stack is stable.

### 19. Foundations: Messages and formatting

**One catalogue, one runtime per app.** `messages/*.json` and `project.inlang` move into the shared
library with #1146's split. Each app compiles its own Paraglide runtime from them, because the two
apps pick the language differently (Paraglide's monorepo guidance: compile per app when the
strategies differ). Keys are shared, with no app prefix; a key only one app uses is fine. AGENTS.md's
key rules apply unchanged.

**The app's language.** A custom client strategy (`defineCustomClientStrategy`) reads the first
locale from `expo-localization` and falls back to `en` for anything grnyte does not ship. The per-app
language from the system settings (decision 13) reaches the app through the same call. The app reads
it at start and when it returns to the foreground, calls `setLocale(locale, { reload: false })` and
re-keys the root, so every screen renders again in the new language.

Checked in the shell prototype on 2026-12-15: Metro bundles grnyte's compiled 1,617 messages for iOS
and Android without errors, messages with parameters render, and a switch at runtime shows German at
once.

**Formatting.** Hermes V1 (the engine of React Native 0.88) lacks `Intl.ListFormat`,
`Intl.RelativeTimeFormat`, `Intl.Locale` and `Intl.PluralRules`. A Release build on a Pixel 5 threw
"undefined cannot be used as a constructor" for all four on 2026-12-15, and Hermes's documentation
lists the same supported set for iOS. `Collator`, `DateTimeFormat` and `NumberFormat` with every
option the PWA uses worked.

- The PWA's formatting helpers move into the library: `src/lib/i18n/relativeTime.ts`,
  `src/lib/i18n/collator.ts`, the pure part of `src/lib/i18n/units.svelte.ts`, and one list helper
  for the inline `Intl.ListFormat` calls in `ProfileView.svelte` and the account deletion page.
- The app loads the `@formatjs` polyfills for those four APIs, with `en` and `de` data only, before
  the root renders.
- Hermes on iOS does not support `notation: 'compact'`. The profile header's counts
  (`ProfileHeader.svelte`) go through a library helper that both apps use, instead of that option.
- `isImperialLocale` reads `navigator.language` through `Intl.Locale(...).maximize()`. The app passes
  the device region from `expo-localization` instead.

### 20. Foundations: Project, variants and versions

**Generated native folders.** `ios/` and `android/` are generated by `expo prebuild` and never
committed. Every native setting lives in `app.config.ts` and config plugins, as in the prototype.

**Two variants,** chosen by an `APP_VARIANT` variable in `app.config.ts`:

| Variant | Bundle ID | Built as | Server |
|---|---|---|---|
| production | `rocks.grnyte` | store builds, TestFlight, Play testing | prod |
| development | `rocks.grnyte.dev` | development client with its own name and icon | the developer's stack |

Both install side by side. "The developer's stack" is the local stack (`grnyte-dev` in
`deployment/SECRETS.md`) reached through the public HTTPS ngrok domain #1276 already uses, because app
links, the Apple sign-in return and associated domains need a public origin. The development variant
is never distributed: a development client loads JS from a URL given in a link.

**The development variant is registered on the developer's stack only.** Apple, Google and grnyte
recognise an app by its ID, and everything so far names `rocks.grnyte` alone. The server's app IDs
therefore come from configuration (`APP_BUNDLE_IDS`, default `rocks.grnyte`), and only a developer's
stack lists both. Prod never names the development ID, and a test pins that prod's default refuses
it. Every reader of `APP_BUNDLE_ID` moves to the list:
- the link files (`association.server.ts`): both app IDs in the Apple file, both packages in the
  Android file;
- the audience check on native Apple sign-in;
- "Confirm with Apple" (`appleReauth.server.ts`): the token audience, and the bundle ID as
  `client_id` in Apple's code exchange and revoke, taken from the app that started the flow;
- Apple's server notifications (`oauth/appleSignInEvents.server.ts`): the accepted audiences;
- the Android sign-in return: `oauth/start` gains an optional `appId` (default `rocks.grnyte`, refused
  unless listed), and the return is `<appId>:/auth`. iOS needs no field: the https return reaches
  whichever app the Apple file's `webcredentials` lists and started the session;
- push registration: the app sends its `bundleId` (decision 4), refused unless listed, and the APNs
  topic comes from the row (decision 8).

The developer's GoTrue lists `rocks.grnyte.dev` among its Apple clients, and the Firebase project
gets a second Android app for the dev package. Sign-in, re-authentication, content links and push
then work in "grnyte dev" against that stack.

**Version numbers.** A tag `app-v<major>.<minor>.<patch>` sets the app version. The build number
(`ios.buildNumber`, `android.versionCode`) is the release workflow's run number, so it only grows.

**No over-the-air fixes yet, so old versions live on.** Every JS fix is a store release, and people
update late. #1147 already sends `X-App-Version` and handles `app_update_required`
(`auth/app-api`). The rule this adds:
- Server and sync changes keep working for every version at or above `app_versions.required`.
- Raising `app_versions.required` is how a broken version is retired.

AGENTS.md's deploy-skew rule already says this ("it keeps answering until `app_versions.required`
passes the last build that used it"); the routes these foundations add (the error ingest and the
update check) are recorded there as called by native builds.

### 21. Foundations: Checks, signing, release and store accounts

**Pull requests.** `ci.yml` gains a Linux job for the app package: typecheck, lint and unit tests. An
`expo prebuild` plus Android debug build runs only when `app.config.ts`, a config plugin or the app's
dependencies change. iOS never builds on a pull request. The Maestro flows run locally before each
release, not in CI.

**The release workflow** (`.github/workflows/release-app.yml`):
- **Trigger:** an `app-v*` tag or a manual start, never a pull request. Every job runs in a GitHub
  environment `release` with the maintainer as required reviewer. The secrets live only in that
  environment.
- **iOS:** on a macOS runner, prebuild, then `xcodebuild archive` with automatic signing
  (`-allowProvisioningUpdates` plus the App Store Connect API key). Xcode fetches the certificate
  and profile itself, so there is no `match` repository. The key has the App Manager role.
- **Android:** on Linux, prebuild, then `bundleRelease` signed with the upload key under Play App
  Signing. Google holds the app signing key and can reset a leaked upload key.
- **Upload:** fastlane only uploads: `upload_to_testflight` and `upload_to_play_store` to the
  internal track with a Google service-account key.
- **What leaves the run:** the Hermes source maps of both platforms are attached to the GitHub
  release for the tag (decision 23). No signed binary is uploaded as an artifact, since the
  repository is public.
- **Secrets in the log:** keys are written to files and never printed. The Play key is a JSON file,
  which GitHub's masking does not reliably redact, so it is never echoed. A derived value is
  registered with `::add-mask::`. fastlane and Gradle run without verbose output.
- **Actions** are pinned to full commit hashes.
- **Production** is released by hand in App Store Connect and Play Console.

**Store accounts.**
- **Apple:** the existing individual team behind `APPLE_TEAM_ID`. The seller shown is the
  maintainer's legal name.
- **Google Play:** a personal account. An organisation account would skip the closed test below but
  makes grnyte a business's app (decided against in review D3).
  - The owner is the Google account that already owns the sign-in client's Cloud project, so Play,
    Firebase Cloud Messaging and the upload service account share one project.
  - The public developer email is a support address.
- **The closed test:** a new personal account needs 12 testers opted into a closed test for 14 days
  in a row before production access, so the test aims at 15 to 20 testers:
  - people the maintainer knows who will use the app;
  - free tester-swap communities;
  - optionally a paid top-up from Testers Community, which has run since 2024 and offers a refund or
    a retest.

  PlayStoreTesters is ruled out: its refund policy excludes the refund its homepage promises.
- **Trader status.** Both stores ask under the EU Digital Services Act whether the developer is a
  trader ("Unternehmer" in the Act, "Gewerbetreibende*r" on Google's German page). grnyte is a
  free, ad-free, open-source, non-commercial project offered privately, so both declarations are
  non-trader. The stores then show the name, country and email, and note that EU consumer rights do
  not apply. `/legal/imprint` stays as it is. Anything that adds income (ads, purchases, paid tiers)
  reopens this declaration first.
- **Timing of the closed test.** The 14 days count testers' continuous opt-in, not one build, so
  the test starts with the first usable build (sign-in, the map, place details) about three weeks
  before the target launch, and later builds ship to the same track while implementation finishes.
  Production access needs 14 days, a stable app with no missing screens, and Google's review
  (usually seven days or less). The first build to reach these testers freezes the `/api/app/v1`
  shapes and needs #1256 first; the TestFlight beta starts with the same build.
- **Order:** iOS launches first; Android follows after the closed test.

**Review account and testers.** Apple's review and Google's production application both need a
working sign-in. A demo region with sample areas, blocks and routes holds no real data.
- **The review account** is a plain member of the demo region, not its owner, and goes only into the
  stores' review notes. Its password changes after each review. Apple's review tests account
  deletion, so the account is recreated and invited again after a review deletes it.
- **Testers** each get their own account, invited to the demo region. No credentials are shared with
  testers.

### 22. Foundations: Ready for over-the-air updates

v1 ships `expo-updates` but publishes no update.
- **Endpoint:** `updates.url` points at a grnyte endpoint that answers "no update available" in the
  Expo Updates protocol.
- **Signing:** a code-signing certificate is embedded (`updates.codeSigningCertificate`); its key
  stays in Bitwarden.
- **Runtime version:** `runtimeVersion` uses the `fingerprint` policy.
- **Launch:** `checkAutomatically: ON_LOAD` and `fallbackToCacheTimeout: 0`, so a launch never waits
  for the check.

The reason is that `expo-updates` must be in a build for that build to ever receive an update. Added
in v1.1, it would reach only people who installed v1.1 from the store. With it in v1, switching
updates on later needs no store release.

The issue checks first that the protocol has an answer meaning "nothing new". The specification has a
`noUpdateAvailable` directive, read but not yet tried against the client. If the client rejects it,
v1 ships without `expo-updates`.

Not in v1: publishing updates, hosting bundles, or a second update channel. Publishing later means
`npx expo export` to storage, a signed manifest per update, and only fixes: Apple's guideline 2.5.2
forbids downloaded code that "introduces or changes features or functionality of the app".

### 23. Foundations: Error reporting

**The app** uses the Sentry React Native SDK, with a DSN pointing at grnyte's own ingest:
- **Off:** `sendDefaultPii: false`, no performance tracing, no session tracking, no replay and no
  screenshots.
- **On:** crash handling for native code, so a crash outside JS arrives as an error event on the next
  launch.
- **No identity:** app reports are not linked to an account. Native crashes are sent on the next
  launch before the app could attach a token, and a token header would go stale within the hour.
  The release, platform and device identify the build, which is what a fix needs.

**The ingest** is a new route at the path the DSN implies.
- **What it keeps:** it accepts Sentry envelopes and keeps only `event` items (errors, including
  native crash events). It drops sessions, transactions, replays, attachments and client reports
  unread.
- **What it writes:** a row in `client_error_logs` with `source: 'client'`. `error` holds the
  exception type, message and frames, in the text shape today's grouping reads. The event's release,
  platform, operating system and device go into the `navigator` jsonb. No schema change.
- **Limits:** the existing rate limit, a size cap per envelope, and the same folding server errors
  use (`noteFailure` in `src/lib/logging/repeats.server.ts`): the first report of an error is stored
  at once, repeats within the next minute are counted but not stored, and the first repeat after that
  minute is stored with the count. The count is per server instance.
- **No sign-in needed,** because errors happen signed out too. The DSN's public key is checked but is
  not a secret. A row is linked to an account only from the web session cookie of a same-origin
  request (the PWA's, as `logClientError` does today), never from the report's own contents.
- **Readers:** the admin errors page and the alert read the rows as they do today.

**Why the Sentry format:** a self-hosted Bugsink accepts the same SDKs, so grnyte can move to a real
tracker later by changing the DSN. The table's own comment calls it disposable once that happens. The
DSN is baked into each build; until updates are switched on (decision 22), pointing a released build
elsewhere needs a store release.

**Readable stack traces.** Release builds report bytecode offsets. The release workflow attaches each
platform's source map to the GitHub release, and `npm run symbolicate -- <release> <platform>` maps a
stored error's frames back to files and lines with `metro-symbolicate`. The repository is public, so
the maps disclose nothing new.

**The PWA keeps its reporter** (`reportClientError` in `src/lib/logging/report.ts`, with its
once-per-page dedupe and storm cap) and only changes what it sends: one Sentry envelope with one
error event, posted to the same ingest, instead of the `logClientError` remote call. No Sentry SDK
enters the PWA bundle. Two things stay:
- `logClientError` in `errors.remote.ts`, for tabs loaded before the deploy.
- `/api/app/v1/client-errors`, as the app contract only widens (`auth/app-api`).

### 24. Foundations: Content links

**Paths are the PWA's, one to one.** The app's routes mirror the PWA's URLs, so an opened link's path
is an app path. `+native-intent.tsx` (`redirectSystemPath`) decides where it opens:
- **Places** (`/areas`, `/blocks`) open in Explore's map sheet or panel (decision 14). A route is
  a page, not a place (decision 14), and opens like the pages below.
- **`/feed`** selects the Feed tab.
- **Anything else** (`/users`, `/ascents`, `/events`, `/notices`) is pushed on the tab that is
  showing, as an in-app link would be. On a cold start that is Explore.

The PWA marks no tab active for those pages either (`isNavItemActive` in
`src/lib/components/AppNav/items.ts`).

**Only grnyte's own https links count.** The router also receives links on the app's scheme
(`rocks.grnyte:`), which any website or app can fire. It routes only https links on grnyte's origin
whose path is in the link list. The sign-in returns stay with the auth session that is waiting for
them (`auth/native-sign-in`: a return reaching the app any other way is ignored), and every other
scheme link is ignored.

**A path the running build does not know** opens in an in-app browser tab (`expo-web-browser`) at
grnyte's origin plus that path, never at a URL taken from the link. The tab does not trigger the app
link again, so it cannot loop. This keeps an older build safe when the link files claim more than it
can show, because the files are served to every installed version.

**Signed out,** the app keeps the target, runs sign-in, then opens it.

**Not on this device** means a plain 404, the same as an id that does not exist, shown only once the
first sync has finished (AGENTS.md: absence claims wait for an answered query). Until then the page
shows its loading state, so a link opened right after sign-in does not flash not-found. The app shows
only what PowerSync synced, which is the person's own regions. It fetches nothing through the API for
someone else's region and never says whether the thing exists. Its wording reuses the PWA's.

**The link list grows with the screens.** Each later screen change adds its prefix to
`APP_LINK_PREFIXES` and the Android intent filters, once the app can show it.
- **Added:** `/ascents`, `/events` and `/notices`. The last is the moderation notice a decision mail
  links to.
- **Region pages by allowlist,** not by prefix: `/regions` (the app admins' region overview), `/regions/:id`, `/stats`, `/moderation`, `/name`,
  `/tags` and `/map-layers/*`, each once its screen exists. Three region pages are the end of a web
  flow and never join:
  - `/regions/new`, where the regionless redirect lands (`REGION_CREATE_PATH`);
  - `/regions/:id/delete` and `/regions/:id/owner/:userId`, where "Confirm with Apple" returns
    (both host `ReauthStep`).

  An allowlist keeps a region sub-page added later in the browser until someone decides otherwise.
  - **Android:** `pathAdvancedPattern` (Android 12 and up) matches `/regions/[0-9]+` and each listed
    sub-page exactly.
  - **iOS:** Apple's patterns have no digit class and `*` also matches `/`, so `/regions/*` alone
    would claim every region page. The Apple file therefore lists, in this order, where the first
    match wins: each listed sub-page (`/regions/*/stats` and so on), then excludes for `/regions/new`
    and `/regions/*/*`, then `/regions/*` for the region page itself.
  - **The test** runs Apple's matching rules and the Android patterns against sample paths, not the
    entry strings: `/regions/new`, `/regions/4/delete`, `/regions/4/owner/7` and an unlisted
    `/regions/4/other` must stay in the browser, and every listed page must open the app. It also
    forbids listing a page that hosts `ReauthStep` or is `REGION_CREATE_PATH`.
- **Unclaimed:** `/notifications`, an account screen nobody links to from outside; a push opens the
  app's screen directly.

A bare prefix with no page behaves as on the web: `/ascents`, `/events` and `/notices` answer 404 in
both clients. `/f/:id`, the public file share page, stays on
the web, since it is the one page a non-member may open.

## Risks / Trade-offs

- [iOS background sending is rare and unpredictable] → The issue and spec promise best effort only;
  drains on background, start and foreground carry most writes; the reminder covers the rest.
- [The iOS photo picker strips GPS or converts HEIC] → Verify on a device in the first build; if it
  does, use the asset library's original file instead of the picker's copy.
- [A long background upload outlives its access token] → Staging uploads are photos (short);
  video TUS uses Bunny's signature, not the user token. Finalize refreshes the session first.
- [Apple's refresh token sealed on a confirm flow row] → Sealed like the rest of the proof, held at
  most until the code is redeemed or the row is swept, and only for confirm flows.
- [OSM blocks the app's traffic] → Distinct User-Agent, caching, attribution, no bulk fetch; the
  later tile-source change is the exit.
- [The custom upload module is native code we maintain] → Kept to one job type with a narrow JS API;
  iOS needs none.
- [`expo-navigation-bar` marks its imperative methods deprecated] → The declarative
  `<NavigationBar hidden />` is used; verify the bar hides on a physical Android 15+ device.
- [From iOS 27, orientation locks are not reliable] → Only the viewer widens orientation; if iOS
  rotates other screens too, they already lay out for any width.
- [Apple environment mismatch] → `apns_environment` per row and `BadDeviceToken` logging; prod
  holds the production key, local stacks the sandbox key.

### The app shell

**Experimental API under the Android bar**
- *Risk:* headless tabs are experimental and could change shape between SDKs.
- *Mitigation:* one component, covered by the device check in #1255.

**Activity restart on a fold**
- *Risk:* changing display density restarted the activity on the Pixel and reset the selected tab.
  A real fold changes screen size, which Expo declares in `configChanges`, so it should not restart,
  but nothing has confirmed it.
- *Mitigation:* #1255 checks the foldable emulator.

**Router `formSheet` quirks on Android**
- *Risk:* the reference app records quirks the prototype (#1264) did not reproduce: Android
  dragging the sheet away despite `gestureEnabled: false`, a screen pushed over the sheet sliding in
  under it, and a lost status-bar inset after an activity restart. Still open: the keyboard snapping
  an Android sheet to its largest detent (only tried at full height), `router.replace` from a
  `formSheet` presenting nothing, and a `flex: 1` wrapper rendering nothing on iOS. Confirmed and
  handled: Android detents reported mid-drag (filter on `stable`) and the nested-scroll handoff
  (decision 14).
- *Mitigation:* #1272 checks the open ones on devices: the keyboard at half height on Android, no
  `router.replace` from the sheet, no `flex: 1` wrapper in it.

**The Android header looks dated next to a Material 3 tab bar**
- *Trade-off:* accepted for v1 and recorded as a gap.

**Losing the PWA's theme switch in the app**
- *Trade-off:* people who wanted dark grnyte on a light phone lose that. Following the system is the
  platforms' expectation.

### The foundations

**iOS Intl not checked on a device**
- *Risk:* the Hermes check ran on Android only; iOS was read from Hermes's documentation.
- *Mitigation:* the app language issue runs the same check in an iOS Release build before the
  polyfill list is final.

**The "no update" answer may not exist as read**
- *Risk:* the client may reject the protocol's `noUpdateAvailable` directive.
- *Mitigation:* the update readiness issue tries it first; if it fails, v1 ships without
  `expo-updates` (decision 22).

**The closed test delays Android**
- *Risk:* the 14-day closed test on the personal account delays the Android launch, longer if
  testers drop out or Google asks for more testing.
- *Mitigation:* 15 to 20 testers opted in on day one (decision 21). It delays Android only; iOS does
  not wait for it. An organisation account remains possible but was decided against (review D3).

**Testers who do not use the app**
- *Risk:* Google refuses production access for "insufficient tester engagement", and the 14 days
  start again.
- *Mitigation:* real testers first, paid ones only to top up the count; the demo region gives
  every tester, on their own account, something to use; a feedback log answers Google's questions.

**Secrets in a public log**
- *Risk:* GitHub's masking is best effort and misses structured values such as the Play key's JSON.
- *Mitigation:* the release rules of decision 21: a protected environment, keys as files never
  printed, `::add-mask::` for derived values, no verbose output, pinned actions. A leaked upload key
  or API key can be reset or revoked.

**Old builds outlive their server**
- *Risk:* without over-the-air updates, a server or sync change can break a version people still
  use.
- *Mitigation:* the compatibility rule of decision 20 and `app_versions.required`.

## Migration Plan

1. #1146 and #1147 land first (Context, Preconditions).
2. Library extraction in the PWA (decision 1), each move with its tests, no behavior change.
3. Server: `device_push_tokens`, the push routes, the APNs and FCM senders and the per-transport
   gate, `/image/*` Bearer, the confirm purpose. All widen; already-loaded web tabs are unaffected.
4. Secrets in Bitwarden for both environments: `APNS_KEY_P8`, `APNS_KEY_ID`, `FCM_SERVICE_ACCOUNT`
   (`APPLE_TEAM_ID` exists); each sender stays off while its secret is unset.
5. The app, then the device checks, then store builds.
6. Foundations (decisions 19 to 24): the message and formatting move with #1146; the error ingest
   before the app reports to it; the store accounts, the review account and the release workflow
   before the first tester build. The PWA's move to the Sentry format follows the ingest and keeps
   the old remote function until the last tab that loaded it is gone.

Rollback: unset the APNs and FCM secrets to stop native sends; the other server changes are
additive.

## Open Questions

- The exact MapLibre network hook for the User-Agent on each platform (a library option or a config
  plugin); either satisfies `map/base-tiles`.
- The ambient cache size within 100 to 300 MB, set after measuring a region's tiles.
