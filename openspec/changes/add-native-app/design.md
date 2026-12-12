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
levers (the update sheet and overlay, `X-App-Version`, `resume()`). Neither exists yet; task 0.1
gates every section after the outside setup of section 1, the device checks of section 2 included.

## Goals / Non-Goals

**Goals:**

- The four feature areas of the proposal, in the app, built over the shared library rather than
  beside it: pure logic moves into the library once and both clients import it.
- No server behavior forks for the app beyond what the specs add: the same handlers, the same
  payloads, the same preference switches.
- No dependency on Google Play services except FCM itself.

**Non-Goals:**

- Porting Svelte components. UI is rebuilt in React Native; only framework-free TypeScript moves.
- The app shell, navigation, PowerSync wiring and the #1238 levers (#1147).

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
  `apns-push-type: alert`, `apns-topic` = bundle id, `apns-collapse-id` = the payload tag (hashed if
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
  appVersion }` with its Bearer. The server upserts on `installation_id`, takes `session_id` from the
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
- Everything else is the existing contract and its device checks (tasks, section 2).

### 8. Schema

`device_push_tokens` (new, in `src/lib/db/serverOnly.ts`, so `generate:zero` never emits it; drizzle
migration through the pipeline; no backfill, the table starts empty):

- `id`, base fields, `user_fk` and `auth_user_fk` (cascade on delete), `installation_id` uuid unique,
  `transport` (`apns`, `fcm`, room for others), `token` unique, `keys` jsonb null (unused now),
  `apns_environment` null, `platform`, `session_id`, `app_version`, `last_seen_at`.
- RLS on with no policies for `authenticated`: only server handlers touch it, and no client ever
  reads a row. Not in any PowerSync stream (`streams.server.test.ts` asserts that).
- Account deletion removes rows through the cascade; the deletion test gains a row.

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

## Migration Plan

1. #1146 and #1147 land first (Context, Preconditions).
2. Library extraction in the PWA (decision 1), each move with its tests, no behavior change.
3. Server: `device_push_tokens`, the push routes, the APNs and FCM senders and the per-transport
   gate, `/image/*` Bearer, the confirm purpose. All widen; already-loaded web tabs are unaffected.
4. Secrets in Bitwarden for both environments: `APNS_KEY_P8`, `APNS_KEY_ID`, `FCM_SERVICE_ACCOUNT`
   (`APPLE_TEAM_ID` exists); each sender stays off while its secret is unset.
5. The app, then the device checks, then store builds.

Rollback: unset the APNs and FCM secrets to stop native sends; the other server changes are
additive.

## Open Questions

- The exact MapLibre network hook for the User-Agent on each platform (a library option or a config
  plugin); either satisfies `map/base-tiles`.
- The ambient cache size within 100 to 300 MB, set after measuring a region's tiles.
