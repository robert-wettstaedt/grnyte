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
- The app shell those features sit in: design language, navigation, settings, the map sheet, forms,
  overlays and adaptive layout (see "The app shell" below).
- The foundations every screen builds on: translations, builds and releases, error reports and
  content links (see "The foundations" below).
- The guidebook screens and the building blocks every content screen reuses (see "The guidebook
  screens" below).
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

### The app shell

- **Design language.** The app looks as close to the stock operating system as the tools allow:
  Liquid Glass and the Human Interface Guidelines on iOS, Material 3 on Android. All chrome (tab
  bar, headers, toolbars, sheets, menus, dialogs) is native. Settings-type screens use Expo UI's
  cross-platform lists. Content screens (feed, entity lists, route detail, profile) are React Native
  views styled from per-platform tokens. Small controls (switches, pickers, segmented controls, date
  pickers) are Expo UI.
- **What survives of grnyte's look**:
  - violet as the iOS tint and the Android Material seed colour;
  - the grade and ascent-status colours (`apps/web/src/lib/entities/guidebook/attributes/grade/scale/color.ts`, shared through the
    library; the PWA's CSS is untouched);
  - the logo.

  The PWA's heading font, warm surface ramp and custom radii are not carried over.

- **Navigation structure.** Three tabs (Explore, Feed, Profile), each with its own stack. Pages
  pushed inside a tab keep the tab bar. The map sheet, forms, editors and the media viewer cover it.
  - iOS uses Expo Router's native tabs.
  - Android uses one custom tab bar on Expo Router's headless tabs: a floating pill on phones and a
    navigation rail from 840 dp wide, coloured from the violet seed. This is the one deliberate
    exception to "stock".
- **Settings.**
  - Settings open from a gear pinned in the Profile tab's top bar.
  - The Profile tab shows the person's avatar, with the person icon as fallback, labelled "Profile".
  - What the system already offers leaves the app's settings: the theme switch, the UI language and
    "Install app". The app's language is the system's per-app language, so the app needs Android 13
    or later.
  - Settings gain an "Email and notification language" select writing `user_settings.contact_locale`.
    It reaches the mail and push grnyte renders itself, not GoTrue's English templates. On the web
    that column is written by the UI language picker today; splitting the web picker is a separate
    change (`split-contact-language`) that ships before the first native build reaches testers.
  - Notification settings link to the system's notification settings.
- **Map sheet.** On a compact, tall window, place details sit in a bottom sheet over the map:
  - The header holds a title, one line of facts and an X that closes the sheet to the bare map.
  - Back walks the places opened in the sheet: the system back on Android, the swipe-back on iOS.
  - The parent moves from the header into a row at the top of the sheet's body.
  - On every other window the same content sits in a panel about 380 dp wide on the leading side.
  - The topo viewer follows the same rule.
- **Sheet prototype first.** A scratch app compared the router form sheet with Expo UI's SwiftUI
  sheet against a fixed checklist (#1264): the router form sheet with a stack inside won on both
  platforms.
- **Forms.** Every form is a modal, with the platform's Cancel and Save placement. Multi-step forms
  are a stack inside one modal. Every form with unsaved input asks before discarding, on every way
  out. Auth and first-run onboarding stay full-screen pages.
- **Overlays.** Each PWA overlay becomes the nearest operating-system primitive. The only custom
  overlays are a toast with undo on iOS and the status pill (sync and loading state and the offers
  screens make through it).
- **Adaptive layout.**
  - Layout depends on the window size only, never on the device type.
  - Orientation is never locked.
  - iPad and Android tablets are supported from the first release.
  - The iPhone Duo inner display gets the regular-width layout.
- **Known gaps, recorded and not built:**
  - the Material 3 stack header on Android;
  - list-detail split views;
  - full iPhone Duo polish, which waits for the Expo SDK after 58.

### The foundations

- **Translations.** One message catalogue in the shared library, compiled into one Paraglide runtime
  per app. The app takes its language from the system. Hermes lacks four `Intl` APIs the PWA uses,
  so the app loads polyfills for them and both apps share the formatting helpers.
- **Builds.** Native folders are generated, never committed. A production and a development variant
  install side by side. Tags set the version.
- **Checks and releases.** Pull requests check the app on Linux. Releases build in a gated GitHub
  Actions workflow: iOS signs with an App Store Connect API key, Android with an upload key under
  Play App Signing, and fastlane uploads to TestFlight and Play internal testing. Production is
  released by hand. No EAS service.
- **Updates.** v1 ships `expo-updates` pointed at a grnyte endpoint that answers "no update", so
  updates can be switched on later without a store release. No update is published in v1.
- **Store accounts.** Apple: the existing individual team. Google Play: a personal account with a
  closed test of 15 to 20 testers. Both declare non-trader: grnyte stays a private, non-commercial
  project. A demo region
  and a review account serve both stores' reviews; testers get their own accounts. iOS launches
  first.
- **Error reports.** The app reports through the Sentry SDK to a grnyte ingest that writes
  `client_error_logs`, errors and native crashes only, not linked to an account. Source maps ride on
  the GitHub release, and a script maps stored errors back to files and lines. The PWA keeps its own
  reporter and sends the same format, with no SDK, in its own issue.
- **Content links.** A link path is the app path. Places open in Explore's sheet, a path the build
  does not know opens in an in-app browser tab, a signed-out link waits for sign-in, and data not on
  the device is a plain 404. `/ascents`, `/events`, `/notices` and the region pages join the link list as their
  screens land; the region pages a web flow ends on (new, deletion, ownership) and `/notifications` stay
  unclaimed.

### The guidebook screens

- **Building blocks.** One icon list shared with the PWA, drawn as SF Symbols and Material Symbols
  where they exist. Loading placeholders shaped like their content. A floating pill at the bottom of
  a place or route for previous and next, with the screen's primary action. Actions in
  four fixed places (action row, more menu, pill, inline), shown by role. FlashList for long lists.
  Descriptions rendered from the PWA's own Markdown rules. Topo thumbnails from the topo viewer's
  drawing. Entries to later screens kept out of production releases.
- **Screens.** Area or sector, block, parking, all routes of an area, route, and route ascents, with
  the PWA's sections. Their writes are save, share, directions and show on map; adding, editing,
  logging and reporting arrive with the editor, logbook and moderation changes. Location is asked
  only when a person wants a distance. The routes list searches, sorts and filters the way each
  platform does.

No URL, remote function export or `manifest.id` changes. Apart from the foundations' error ingest
(a new route), the PWA's move to the same error format and the link files growing with the app's
screens, this change plans the native client only. Already-loaded tabs keep working across each of
those deploys: the old error remote function stays until they are gone.

## Non-goals

- The app's other screens and features (the guidebook's editors, logbook, feed and comments, settings beyond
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

### The app shell

- A per-app dark or light override in the native app. The app follows the system appearance.
- A sidebar on iPad or the iPhone Duo. The tab bar stays, because the HIG prefers it for three tabs.
- List-detail and split views (Expo's split view is alpha).
- A Material 3 collapsing header on Android (only in Expo's alpha experimental stack).
- Shared element and zoom transitions, link previews (iOS-only and partly alpha).
- Changes to the PWA's settings, sheet header or navigation. Its breadcrumb, settings cog and theme
  switch stay as they are. Splitting the PWA's language picker into UI and email language is its own
  change (`split-contact-language`).
- Android 12 and older.

### The guidebook screens

- Adding, editing, moving, merging, deleting, logging an ascent and reporting: their entries are
  placed, their screens come with the editor, logbook and moderation changes.
- Queuing save while offline: the offline queue epic (#1148) adds it.
- Changing the PWA's guidebook pages. Better skeletons on the web are a separate issue.

### The foundations

- Any Expo account service: EAS Build, Submit, Update, Workflows or Observe.
- Publishing over-the-air updates in v1.
- Performance tracing, session tracking, replays, and running Bugsink or another tracker.
- iOS builds and Maestro flows in CI.
- A legal entity founded for grnyte.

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

- `interface/native-look`: what the native app draws natively, what grnyte keeps of its own look,
  how the two platforms may differ, and which overlays are custom.
- `navigation/native-tabs`: the three tabs, their stacks, when the bar is covered, the Android bar
  and rail, the Profile tab icon, and how settings are reached.
- `navigation/map-sheet`: place details over the map in the native app: header, close, place
  history, the parent row, and the sheet or panel choice.
- `interface/native-forms`: how a form is presented in the native app, where Cancel and Save sit,
  and multi-step forms.
- `interface/adaptive-layout`: how the native app adapts to window size, orientation, tablets and
  foldables.

- `interface/screen-building-blocks`: icons, loading placeholders, the previous and next pill,
  where actions sit, long lists, rendered descriptions, topo thumbnails, and keeping entries to
  unbuilt screens out of a release.
- `guidebook/native-screens`: the native area, block, parking, routes list, route and ascents
  screens: sections, header, actions, location use, and the routes list's search, sort and filter.

- `navigation/content-links`: where an opened grnyte link lands in the native app, what happens to a
  path it cannot show, a link opened signed out, and data not on the device.
- `interface/error-reporting`: what an error report may contain, how the ingest stores it, and what
  it drops.

### Modified Capabilities

- `media/video-controls`: in the native app, hidden controls also hide the system bars, and the
  viewer follows the phone's orientation.
- `auth/native-sign-in`: Android offers "Confirm with Apple" through the browser handoff instead of
  the code only.
- `auth/native-handoff`: `oauth/start` accepts a `confirm` purpose, and an optional app ID that
  picks the Android return (`<appId>:/auth`) on a stack configured for more than one app.
- `auth/sessions`: ending a session also stops pushes to the device it was on.
- `auth/account-deletion`: deletion also removes the person's native push tokens.
- `sync/offline-writes`: the native app sends queued writes from the background, best effort and
  scheduled by the operating system, under the same rules as in the app.

- `navigation/back-navigation`: back inside the native map sheet walks the places opened in it, and
  swiping a native form sheet away counts as a way out that asks first.
- `interface/confirmations`: in the native app a confirm step is the platform's own dialog. The
  stacked and bottom-right layouts apply to the web app.

- `auth/app-links`: the link files name the configured app IDs; the content paths they claim grow
  to ascents, events, moderation notices and region pages by allowlist; the region pages a web flow
  ends on and notifications stay unclaimed.

## Impact

- A new Expo app package (#1146 creates the monorepo). Dependencies: `@maplibre/maplibre-react-native`
  11, `expo-location`, `expo-notifications`, `expo-image`, `expo-video`, `expo-image-picker`,
  `expo-file-system`, `expo-background-task`, `react-native-svg`, `react-native-gesture-handler`,
  `react-native-reanimated`, `@shopify/react-native-skia`, `tus-js-client`. One custom native module
  for Android user-initiated upload jobs.
- Server: new server-only table `device_push_tokens` in `apps/web/src/lib/infra/db/connection/serverOnly.ts` (RLS on, no
  client policies, never synced); new `apns.server.ts` and `fcm.server.ts` beside
  `apps/web/src/lib/entities/feed/notification/push/push.server.ts` over `node:http2`, `fetch` and `jose`, with the
  cron's push gate per transport; `/api/app/v1/` routes to register and remove a token and to send a
  test push;
  `apps/web/src/routes/image/[...resourcePath]/+server.ts` and the auth hook (`apps/web/src/lib/infra/hooks/auth.server.ts`)
  read a Bearer token there; `oauth/start` gains `confirm`; session end and account deletion remove
  token rows.
- Secrets in Bitwarden for both environments: the APNs `.p8` key, key id and team id, the FCM service
  account. `ANDROID_CERT_SHA256` and `IOS_APP_ASSOCIATION_ENABLED` as before.
- No URL, remote function export or `manifest.id` changes; already-loaded web tabs are unaffected.
  `/image/*` only widens. New `/api/app/v1/*` shapes are free until the first build reaches testers.
- GoTrue configuration (second stack, prod, shared stack): `rocks.grnyte` in the Apple client list.
- `/legal/privacy`: Apple and Google receive notification titles for delivery.

### The app shell

- **PWA pieces it maps, as reference only:**
  - tab bar: `apps/web/src/lib/components/shell/AppNav/` (`items.ts`, `TabBar.svelte`, `NavRail.svelte`) and
    `apps/web/src/routes/(app)/(shell)/+layout.svelte`;
  - map sheet: `apps/web/src/routes/(app)/(shell)/(explore)/(map)/+layout.svelte` and
    `apps/web/src/routes/(app)/(shell)/(explore)/Modal/*` (`sheetState.svelte.ts`, `SheetHeading.svelte`);
  - forms: `apps/web/src/lib/components/forms/core/Form.svelte`;
  - overlays: `apps/web/src/lib/components/overlay/Modal/`, `apps/web/src/lib/components/overlay/Dialog.svelte`,
    `apps/web/src/lib/ui/context/toast/`, `apps/web/src/lib/ui/connectivity/pill.svelte.ts`;
  - profile and settings: `apps/web/src/lib/entities/membership/user/profile/ProfileHeader.svelte` (the settings cog),
    `apps/web/src/routes/(app)/settings/+page.svelte` (theme switch, language, `InstallApp`).
- **Dependencies (app package):**
  - `expo-router` (native tabs, headless tabs `expo-router/ui`, stack toolbar);
  - `@expo/ui` (universal, SwiftUI and Jetpack Compose layers, `useMaterialColors`);
  - `expo-glass-effect`, `expo-symbols`, `@expo/material-symbols`, `expo-haptics`;
  - `react-native-safe-area-context`, `react-native-screens`.

  Versions are pinned by the Expo SDK #1147 lands on.

- **App config:**
  - `orientation: default`;
  - `ios.supportsTablet: true`;
  - no `requireFullScreen`;
  - Android `minSdkVersion` 33 (Android 13);
  - iOS deployment target 26 (Liquid Glass and the iOS 26 APIs the design uses);
  - Android predictive back off: with it on, back leaves the app from inside the sheet (#1264).
- **Copy:** native settings drop the theme and install strings from use. This change adds the strings
  for the pieces it builds (the parent row, the link to the system's notification settings, the email and notification
  language row), under the
  existing domain prefixes. The discard confirmation reuses `form_leaveConfirm`. Strings of later
  screens (for example "background notifications not available") are added by the
  screen changes that use them.

### The foundations

- **Moves into the shared library:** `messages/`, `project.inlang`, `apps/web/src/lib/ui/i18n/relativeTime.ts`,
  `apps/web/src/lib/ui/i18n/collator.ts`, the pure part of `apps/web/src/lib/ui/i18n/units.svelte.ts`, and a list and a
  compact-number helper replacing the inline `Intl` calls in `ProfileView.svelte`,
  `ProfileHeader.svelte` and `apps/web/src/routes/(app)/settings/account/delete/+page.svelte`.
- **Dependencies (app package):** `expo-localization`, the `@formatjs` polyfills for `Intl.Locale`,
  `PluralRules`, `ListFormat` and `RelativeTimeFormat`, `expo-updates`, `@sentry/react-native`,
  `expo-dev-client` (development variant only).
- **Server:** a new route for the Sentry-format error ingest, writing `client_error_logs` (no schema
  change); a new endpoint answering the update check; `APP_LINK_PREFIXES` in
  `apps/web/src/lib/auth/app/contract/constants.ts` grows with the screens; `APP_BUNDLE_ID` becomes the configured
  `APP_BUNDLE_IDS` in `constants.ts`, `association.server.ts`, the native Apple sign-in audience
  check, `appleReauth.server.ts`, `oauth/appleSignInEvents.server.ts`, `APP_RETURNS` and push
  registration; `oauth/start` gains an optional `appId` in `v1.contract.json` (a widening).
- **PWA:** `apps/web/src/lib/infra/logging/capture/report.ts` posts a Sentry envelope to the ingest instead of calling
  `logClientError`; `apps/web/src/lib/infra/logging/errors.remote.ts` and `/api/app/v1/client-errors` stay.
- **Repository:** `.github/workflows/ci.yml` gains the app job, a new
  `.github/workflows/release-app.yml`, a `release` environment with required review, a
  `symbolicate` script, and the ingest and update-check routes recorded in AGENTS.md's deploy-skew
  list as called by native builds.
- **Outside the repository:** the Play Console account, the App Store Connect
  API key, the Play upload key and service account, the update signing key in Bitwarden, a demo
  region and review account, and the store listings with their privacy answers (error reports
  collected for app function).

### The guidebook screens

- **PWA pieces it maps, as reference only:** the six pages in design "The guidebook screens";
  `apps/web/src/lib/components/` `ActionBar`, `MoreMenu`, `SaveButton`, `ShareButton`, `DirectionsButton`,
  `ShowOnMapButton`, `SiblingNav`, `Skeleton`, `QueryState`, `ReferencedBy`, `GradeHistogram`,
  `Markdown`; `apps/web/src/lib/components/display/visual/Icon/icons.ts`.
- **Moves into the shared library:** the icon list (names only; each client keeps its own Lucide
  map), `toSheetNav`, the sibling orders (`block/order.ts`, `orderRoutesByTopo`), the routes list's
  `sort.ts`, filter matching, the text-search rule, grade labels, the permission and distance
  helpers, the reference helpers, and `apps/web/src/lib/components/display/text/Markdown/` (the remark
  plugins); the PWA imports each back.
- **Dependencies (app package):** `@shopify/flash-list`, `lucide-react-native`, `react-native-svg`,
  and the remark packages through the shared library (`unified`, `remark-parse`, `remark-gfm`,
  `mdast-util-find-and-replace`, `unist-util-visit`).
- **Copy:** the strings of the six screens reuse the PWA's keys where the wording is the same; new
  ones (the pill's position, "Show distance", the not-built-yet notice) follow the existing
  prefixes.
- **Release workflow:** refuses a production release while any not-built-yet entry remains
  (`notYet`); tester builds still go out.
- **Content links:** `/parking` joins the link list and the Android intent filters with the parking
  screen.
- **AGENTS.md:** the icon rule names the app's Lucide map beside `icons.ts`.
