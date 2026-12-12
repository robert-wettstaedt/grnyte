## Why

grnyte goes to the app stores as a native app built with Expo on PowerSync (#1155), beside the PWA.
`add-native-auth-handoff` built the server side of native sign-in but nothing has called it from a
device yet, and the map, push, media and sign-in features the PWA has were never planned for a
native client. This change holds that app, the native equivalents of those features, and the device
checks moved here from `add-native-auth-handoff` on 2026-11-17.

## What Changes

- The native equivalents of four PWA feature areas for the Expo app (#1146, #1147): the explore
  map, push notifications, image and video viewing and uploading, and sign-in. The app aims at full
  parity with the PWA; the remaining screens and features are planned in later changes.
- Map: MapLibre React Native on the same OSM raster tiles as the web, with a distinct
  `grnyte/<version>` User-Agent, tile caching of at least 7 days and visible OSM attribution. Region
  layers (WMS and `{bbox-epsg-3857}` templates) carry over unchanged. Location is while-in-use only,
  with a compass heading, and works without Google Play services.
- Push: grnyte's server sends to APNs and FCM directly, with no third-party relay. Native tokens get
  their own table, keyed by app installation, tied to the session that registered them, and
  removed when that session ends. Android notification channels mirror the preference groups; a
  channel turned off in Android settings shows its switch off in the app without changing the
  account's preference.
- Notifications the app raises itself: a queued write refused while the app is in the background,
  a reminder when queued writes are still unsent after a day, and progress for a media upload on
  Android.
- Media: `/image/*` also accepts the app's Bearer token. Photo and video uploads send the original
  file, keep going while the app is in the background (video on iOS resumes on return), and finish
  after a restart. The media viewer fills the screen with grnyte's own controls under the
  `media/video-controls` rules; hiding the controls also hides the system bars, as in a phone's
  photo app, and the viewer turns with the phone.
- Sign-in: "Confirm with Apple" on Android through the browser handoff (a `confirm` purpose on
  `oauth/start`). Everything else follows `add-native-auth-handoff` as built.
- The device checks of `add-native-auth-handoff` (its tasks 12.1 to 12.14), run in this app, and
  its outside setup still open (its tasks 1.3 and 1.4).

## Non-goals

- The app's other screens and features (guidebook, logbook, feed and comments, settings beyond
  notifications and sign-in, regions, moderation, admin and ops), the topo editor, the location
  picker, the parking path editor, the block reorder map and the region-layer admin pages. Each is
  planned in its own later change over the foundations laid here.
- Offline map downloads and a vector basemap. OSM's tile policy forbids offline use; both clients
  move to another tile source together in a later change (candidates: OpenFreeMap, a self-hosted
  Protomaps planet file).
- App attestation (App Attest, Play Integrity) and a Chrome Auth Tab module. Attestation cannot
  protect sign-in without refusing phones that cannot attest, such as GrapheneOS, and a fake app
  can still ask for a password. The client impersonation risk stays accepted as recorded in
  `add-native-auth-handoff/design.md`.
- Push on Android without Google Play services (UnifiedPush or a connection of the app's own). Such
  a phone catches up through the inbox when the app opens.
- Per-device notification preferences. The table leaves room for them; the behavior change is its
  own change.
- Picture in picture, a biometric app lock, passkeys, native Google sign-in.
- Distribution outside the stores beyond installing the Play build through Aurora Store; a GitHub
  APK or an F-Droid repository is a later decision.

## Capabilities

### New Capabilities

- `notifications/native-push`: registering, moving and removing a device's push token, sending to
  APNs and FCM, Android channels and their sync with the app's switches, opening the right screen
  from a notification, the badge.
- `notifications/device-notifications`: notifications the app raises without the server: a refusal
  while in the background, the unsent-writes reminder, upload progress.
- `media/uploads`: how a native photo or video upload survives the background and a restart, and
  when it is finalized.
- `media/image-access`: who may fetch an image's bytes, by cookie session or Bearer token, which
  size an anonymous caller gets, and that signing out removes cached images from the phone.
- `map/base-tiles`: where the basemap comes from and the tile policy every client follows
  (identification, caching, attribution, no bulk download).

### Modified Capabilities

- `media/video-controls`: in the native app, hidden controls also hide the system bars, and the
  viewer follows the phone's orientation.
- `auth/native-sign-in`: Android offers "Confirm with Apple" through the browser handoff instead of
  the code only.
- `auth/native-handoff`: `oauth/start` accepts a `confirm` purpose.
- `auth/sessions`: ending a session also stops pushes to the device it was on.
- `auth/account-deletion`: deletion also removes the person's native push tokens.
- `sync/offline-writes`: the native app sends queued writes from the background, best effort and
  scheduled by the operating system, under the same rules as in the app.

## Impact

- A new Expo app package (#1146 creates the monorepo). Dependencies: `@maplibre/maplibre-react-native`
  11, `expo-location`, `expo-notifications`, `expo-image`, `expo-video`, `expo-image-picker`,
  `expo-file-system`, `expo-background-task`, `react-native-svg`, `react-native-gesture-handler`,
  `react-native-reanimated`, `@shopify/react-native-skia`, `tus-js-client`. One custom native module
  for Android user-initiated upload jobs.
- Server: new server-only table `device_push_tokens` in `src/lib/db/serverOnly.ts` (RLS on, no
  client policies, never synced); new `apns.server.ts` and `fcm.server.ts` beside
  `src/lib/entities/notification/push.server.ts` over `node:http2`, `fetch` and `jose`, with the
  cron's push gate per transport; `/api/app/v1/` routes to register and remove a token and to send a
  test push;
  `src/routes/image/[...resourcePath]/+server.ts` and the auth hook (`src/lib/hooks/auth.server.ts`)
  read a Bearer token there; `oauth/start` gains `confirm`; session end and account deletion remove
  token rows.
- Secrets in Bitwarden for both environments: the APNs `.p8` key, key id and team id, the FCM service
  account. `ANDROID_CERT_SHA256` and `IOS_APP_ASSOCIATION_ENABLED` as before.
- No URL, remote function export or `manifest.id` changes; already-loaded web tabs are unaffected.
  `/image/*` only widens. New `/api/app/v1/*` shapes are free until the first build reaches testers.
- GoTrue configuration (second stack, prod, shared stack): `rocks.grnyte` in the Apple client list.
- `/legal/privacy`: Apple and Google receive notification titles for delivery.
