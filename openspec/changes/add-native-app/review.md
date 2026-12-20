# Plan review: add-native-app

Status: clean

## Rounds

- Round 1: snapshot `0e70e6a4b7c6c498dbab9710d5a33d9c507ce2de`, reviewers reader, grounding, security. 0 decisions pending from findings, 1 decision (P27), 33 findings: 26 fixed, 0 rejected, apply notes written into tasks.md.
- Round 2: snapshot `0c951636e031f6f0633a464ac52cd965cafb5300`, reviewers reader (fresh), grounding, security. 1 decision (P27, open), P1 reopened and fixed, 2 new majors fixed (P30, P31), 3 apply notes (P32-P34); all other fixed rows confirmed by their reviewers.
- Round 3: snapshot `ab7ba43bb7655cbc2fed76ac0eb2ef0112afb5fc`, reviewers reader (fresh), grounding, security. Clean: P1, P30, P31 and every earlier fixed row confirmed; 2 apply notes (P36, P37), 1 nit (P38). Open decision: P27.

## Paraphrases

Round 1 (reader):

- What this proposes: grnyte's first native app with Expo, at full PWA parity, on a shared library
  extracted from the PWA (map tier rules, donut SVG, polyline codec, region-layer URL builder, camera
  rules, topo path and editor logic, push payload, `pathnameFor`, upload limits). The app adds
  MapLibre React Native on the same OSM tiles under a new tile-policy spec; direct APNs and FCM push
  over a new never-synced `device_push_tokens` table tied to the registering GoTrue session; local
  notifications for a background refusal and day-old unsent writes; Bearer access to `/image/*`;
  original-file uploads that survive background and restart; a full-screen rotating media viewer; and
  a `confirm` purpose on `oauth/start` so Android can "Confirm with Apple" through the browser. It
  also takes over the device checks and outside setup moved from `add-native-auth-handoff`.
- How the existing system works, per this plan: the web map is OpenLayers through `createBaseMap`,
  markers are zoom tiers from PowerSync SQL over the `map` stream, region layers are WMS or bbox
  templates in `regions.settings.mapLayers`. Push is Web Push only: `push.server.ts` sends to
  `push_subscriptions` from the 5-minute cron through directed, digest and admin-alert senders, with
  the `push.ts` payload, `pathnameFor` links and dead endpoints deleted on failure. `/image/*`
  authorizes from `locals.userRegions`, which only the cookie session fills, and `/api/app/` is
  Bearer-only. Bunny media is Referer-authorized; photos are a staging PUT then `uploads/image`, video
  is TUS to Bunny. The native auth contract is built, and #1146 (monorepo) and #1147 (app shell) are
  assumed first.

Checked against intent: both paraphrases match.

Round 2 (reader, fresh): matches round 1, adding the rewritten polyline codec and WMS builder, the per-transport gate, the `push/test` route, the `refused` option, the sign-out wipe, the carrier sealing Apple's refresh token for confirm flows and `oauth/exchange` granting with the app's Bearer, and #1146/#1147 as preconditions. Checked against intent: matches.

Round 3 (reader, fresh): matches round 2, with task 0.1 gating section 2 onward, the browser return handing back only a code and `oauth/exchange` granting with the app's Bearer, and #1146's library carrying the PowerSync schema, streams and SQL. Checked against intent: matches.

## Claim table

Round 1 (grounding), contradicted or missing only; every other claim holds (full table in the
round's notes):

| Claim | Status | Row |
|---|---|---|
| polyline codec framework-free | contradicted | P13 |
| WMS/template URL builder in `layers.svelte.ts` | contradicted | P14 |
| group mapping in `dispatch.ts:30-66` | contradicted | P16 |
| senders off while their secret is unset | contradicted at the cron | P17 |
| test push can call `deliver` | contradicted | P10 |
| app-only recipients reached by the digest | missing | P6 |
| batched liveness read | missing | P25 |
| refusal callback on `createUploader` | contradicted | P3 |
| new table in `schema.ts` kept out of Zero | contradicted | P15 |
| "decision 10/12", "design Risks" in this design | missing (archived design) | P4 |
| monorepo, shared library, app package | missing | P5 |
| env vars of task 1.1 | partly stale | P26 |

## Findings

| # | raised by | file:line | severity | claim | status | reason/evidence |
|---|---|---|---|---|---|---|
| P1 | security, reader | design.md:176-180, native-handoff spec:26-41, tasks 5.2 | blocker | Android Apple confirm cannot run on the browser return (no Bearer on `/auth/callback/*`), artifacts disagree on where it is granted, carrier `take` claims only signin/link | fixed | `flow.server.ts:150-166` needs `ctx.verifiedToken`; `carrier.server.ts` drops the refresh token and claims `['link','signin']`. Design 7 now redeems at `oauth/exchange` with Bearer and session match, seals the refresh token for confirm only; tasks 5.2-5.4. Round 2 reopened (major): native-handoff spec still said granted on return and "storing nothing from Apple"; spec rewritten to code-only return, grant on redemption, token held sealed until redeemed or swept |
| P2 | security | design.md:148-149, tasks 8.1, 7.5 | major | private images cached on the phone survive sign-out | fixed | `wipe.ts:18-31` clears the web cache. Spec `media/image-access` gains a sign-out requirement; design 6 sign-out wipe; task 8.2 |
| P3 | reader, grounding | design.md:137, tasks 7.6 | blocker | `createUploader` has no refusal callback | fixed | `queue.ts:109-118` takes only applied/entries/outdated/send. Design 5 adds a `refused` option; task 3.9 |
| P4 | reader, grounding | tasks.md:15-33 | blocker | section 2 points at the archived design's decisions and proposal Impact, and at a throwaway uncommitted `expo-auth-test/` | fixed | dated correction note under section 2 maps each reference and replaces 2.1's `git status` check |
| P5 | reader, grounding | design.md:29-31, tasks section 3 | major | #1146 and #1147 do not exist and nothing waits for them; the queue is not in the extraction list | fixed | Context Preconditions, task 3.0, task 3.8 |
| P6 | reader, grounding | design.md:99-101, task 4.5, native-push spec:56 | major | the digest picks recipients from `push_subscriptions` only | fixed | `digestRun.server.ts:35-51`. Design 4 union; spec scenario; task 4.7 |
| P7 | reader | native-push spec:109-116, design.md:107,122, task 3.4 | major | one digest spans three switches and the test push has no group, so "its group's channel" is undefined | fixed | channels now directed, reactions, comments, digest, uploads-sync, admin; spec rewritten with a Digest scenario; task 3.7 |
| P8 | reader | design.md:52-57, tasks 6.3, 8.9, 10.1 | major | fingerprint and canonicalizers not extracted; `known` capture point unchecked | fixed | design 1 and 2; task 3.6; tasks 8.10 and 10.1 verify `known` |
| P9 | reader, security | proposal.md:88 vs design.md:194 | apply-note | "own-row RLS" vs no policies | fixed | resolved with P15: proposal now says server-only, no client policies |
| P10 | grounding, reader | design.md:101 | major | routing `sendTestPush` through `deliver` changes the web and buzzes phones; the app has no test push | fixed | `notifications.remote.ts:19-61`. Web unchanged; new `push/test` route and spec requirement; tasks 4.3, 7.4 |
| P11 | reader | design.md:124,136,46 | apply-note | undefined terms (an outside project's hook, `resume()`, #1238 levers) | fixed | Context defines `resume()` and the levers; the outside reference is replaced by the behavior |
| P12 | reader | design.md:115-118,191-193 | apply-note | both `installation_id` and `token` unique; YAGNI columns | apply-note | design 4 deletes the other row holding the token first; tasks 4.1 note on `last_seen_at`; `keys` stays (room for another transport, proposal Non-goals) |
| P13 | grounding | design.md:45,52-53, tasks 3.1 | blocker | `polyline.ts` imports OpenLayers | fixed | design 1 makes it new pure code; task 3.2 with byte-identical note |
| P14 | grounding | design.md:54,77-78, tasks 3.1 | blocker | no WMS URL builder exists; `TileWMS` builds it | fixed | design 1 new builder tested against `TileWMS` URLs; task 3.3 |
| P15 | grounding, security | tasks 4.1, design.md:188-195 | blocker | `schema.ts` feeds `generate:zero`; server-only tables live in `serverOnly.ts` | fixed | design 8 and task 4.1 use `serverOnly.ts`; proposal Impact |
| P16 | grounding | design.md:17,57, tasks 3.4 | blocker | the source-type-to-switch mapping is `TRAITS.push` in `sourceType.ts`, not `dispatch.ts:30-66` | fixed | Context and design 1; task 3.7 modifies `sourceType.ts` |
| P17 | grounding | design.md:224, tasks 4.5, 4.7 | major | the cron gates on VAPID only, so native senders never run without VAPID | fixed | `+server.ts:44-62`. Design 4 per-transport gate; task 4.8 |
| P18 | grounding | config rule, tasks 10.x, 6.4 | major | tasks bundle many screens | decision (6.4 fixed) | 6.4 split into 6.4-6.6 and 6.8-6.9; section 10 is P27 |
| P19 | grounding | tasks sections 3-10 | major | new files not marked create | fixed | every task in sections 3-10 marks create or modify |
| P20 | security | design.md:110 | apply-note | `BadDeviceToken` logged where admins read it | apply-note | design 4 logs service and row id; task 4.4 note |
| P21 | security | task 4.7 | apply-note | FCM service account scope | apply-note | task 4.10 note |
| P22 | reader | design.md:76-78 | apply-note | region `attributions` would render as HTML in MapLibre | apply-note | design 3; parser extracted in 3.1; task 6.3 note |
| P23 | reader | v1.contract, native payload | apply-note | deploy-skew records for new routes and payload | apply-note | tasks 4.2 and 4.4 notes |
| P24 | reader | task 11.1 | apply-note | where strings live; missing copy | apply-note | 11.1 lists the missing copy; note on the catalog |
| P25 | grounding | design.md:113 | apply-note | `isSessionLive` checks one session per call | apply-note | design 4 batched query; task 4.6 |
| P26 | grounding | task 1.1 note | apply-note | `ANDROID_CERT_SHA256` already documented | apply-note | correction note under 1.1 |
| P27 | grounding | tasks section 10 | decision | section 10 bundles whole screen areas per task | fixed | user 2026-12-12: this change plans only the four feature areas (explore map, push, media viewing and uploading, sign-in); other screens, the topo editor, location picker, parking path editor, reorder map and region-layer admin pages move to later changes. Section 10 removed, scope narrowed in proposal, design and tasks; review set stale |
| P28 | reader | tasks 4.3-4.5, 5.1 | apply-note | no seen-red step | apply-note | seen-red named on 3.9, 4.4, 4.5, 4.6, 5.1 |
| P29 | security | proposal.md:88 | apply-note | own-row read policy would contradict "never return a token" | fixed | same as P9 |
| P30 | grounding, reader | tasks.md:18, design.md Preconditions, tasks 3.0 | major | section 2 runs before the #1146/#1147 gate though 2.1 now builds in their app package | fixed | gate moved to task 0.1 ahead of section 2; correction note: 2.1 and 2.2 extend what #1147 built |
| P31 | reader | design.md:47-49, tasks 3.8, 6.2 | major | round-1 rewrite dropped #1146's scope (schema, streams, SQL); `queueable.ts` pulls entity queue modules and DTOs | fixed | Preconditions restate #1146's scope; task 3.8 moves the queue entries and their dependencies #1146 did not |
| P32 | reader | design.md:138-142, task 4.8 | apply-note | with any transport configured, a recipient whose only transport is unset gets rows stamped and the digest watermark advanced | apply-note | note and test under 4.8 |
| P33 | reader | design.md:196-198, image-access spec:51 | apply-note | wipe misses in-flight uploads, search history, recently viewed; uploads spec record lifetime | apply-note | note under 8.2 |
| P34 | reader | design.md:42-43 | apply-note | "never in Zero" overstates: the replica holds server-only tables | apply-note | design wording now "not in the Zero schema"; note under 4.1 |
| P35 | reader | tasks 4.9 | nit | marks no file | nit | verification-only task |
| P36 | reader | tasks.md:51 (3.8) | apply-note | `queue.ts` imports `DAY_MS` (Paraglide) and `formError`; reaction queue imports `@powersync/web` types | apply-note | note under 3.8 |
| P37 | reader | native-handoff spec:26, task 5.4 | apply-note | a confirm code redeemed by another session is not recorded like `link_caller_mismatch` | apply-note | note under 5.4 |
| P38 | reader | design.md:48, tasks.md:16 | nit | "engine-neutral contracts" and #1146's "stated scope" are defined in `openspec/changes/migrate-sync-to-powersync-milestone/roadmap.md:9`, not cited | nit | listed; cite the roadmap row when next editing |

## Merged: the app shell review (`add-native-app-shell`)

On 2026-12-14 the app shell plan was merged into this change and its tasks were cut into GitHub issues (`tasks.md`). Its review history follows unchanged; its task numbers (1.x, 2.x) refer to the shell plan as reviewed, now the issues listed in `tasks.md`. The merged change needs a new plan review (task 8.2).

Shell review status at merge: clean

### Rounds

- Round 1: snapshot `36d4361d17463eb2fb1307357c4a4d0d0184e2ad` (range `fd3414b4..36d4361d`). Reviewers: reader, grounding (opus). Security not triggered (the plan names no auth, hook, server or schema path). Result: 1 decision, 1 blocker and 19 majors fixed, 7 apply notes.
- Round 2: snapshot `ace2eefd39c78b91c7b9017f6a9a0dbb9a1aa7a8` (range `36d4361d..ace2eefd`). Reviewers: reader (fresh), grounding (resumed). All 18 fixed rows confirmed. Result: 1 blocker and 5 majors fixed, 1 dispute (P18) upheld and fixed, 4 apply notes.
- Round 3: snapshot `ad9b31c4817a8c8bed6f52883b2722a0a7e09f83` (range `ace2eefd..ad9b31c4`). Reviewers: reader (fresh), grounding (resumed). Every fixed row confirmed except P25, reopened as P34. No blocker. Two majors, both on round 2's task 0.2 and fixable without changing spec behaviour or the approach: convergence stop, written as apply notes. The tracked item behind P34 is decision D2. Review marked clean at round 3 (cap).

### Paraphrases

### Round 1 (reader)

**What this proposes.** The change sets the frame for the Expo native app before any screen is built. Chrome is the operating system's own (Liquid Glass and the HIG on iOS, Material 3 on Android). Settings-type screens use Expo UI lists, content screens are React Native views, and grnyte keeps only its violet seed or tint, the grade and ascent-status colours, and the logo. Navigation is three tabs (Explore, Feed, Profile), each with its own stack: NativeTabs on iOS, and on Android a custom floating pill that becomes a rail from 840 dp. Settings open from a gear in the Profile tab's top bar. Places open in a bottom sheet over the map on compact tall windows and in a leading panel of about 380 dp otherwise; the header has a title, a fact line and close, a parent row sits at the top of the body, and back walks the places opened in the sheet. Before that, a scratch prototype picks between the router formSheet and the SwiftUI BottomSheet. Forms are modals with each platform's Cancel and Save placement and an unsaved-changes guard. PWA overlays become OS primitives, except the toast and the status pill. Layout follows the window size only, and orientation is never locked.

**How the existing system works, per this plan.** The PWA draws its own tab bar (`TabBar.svelte`) and switches to a rail (`NavRail.svelte`) at 768 px. Places open in a sheet or panel whose `SheetHeading` shows a `headerLeft`, a breadcrumb subtitle and a title. Close calls `dismiss(exploreReturn)`, and the map pads its camera by `sheetTop`. Forms use `Form.svelte`'s task bar (Cancel chip, title, submit) with `waitFor` and fingerprint rules. Overlays are its own `Modal`, `Dialog`, toast (bottom, at most 3, 5 s) and `StatusPill` (250 ms show delay, 200 ms linger). The settings cog sits in `ProfileHeader`'s scroll content, and the settings page has a theme switch, a UI language select, an email language and `InstallApp`. The native app package (#1146) and its shell (#1147) do not exist yet.

Ruling on the paraphrases: both match the intent, except "an email language" in the second, which repeats the plan's wrong claim (P15).

### Round 2 (reader)

**What this proposes.** Before any screen exists, the change fixes the native Expo app's frame. Chrome is the operating system's own (Liquid Glass and the HIG on iOS, Material 3 on Android), settings-type screens use Expo UI's universal lists, content is React Native views, and grnyte keeps only its violet (iOS tint, Android seed), its grade and ascent-status colours from the shared `color.ts`, and its logo. Navigation is three tabs with a stack each: NativeTabs on iOS, and on Android one headless-tabs component that is a floating pill below 840 dp and a rail above. Settings are pushed from a gear in the Profile top bar, drop theme, install and UI language (the app follows the system's per-app language, so Android 13+), and gain an email and notification language select writing `contact_locale`. Places open in a non-dismissable bottom sheet on compact tall windows and a ~380 dp leading panel otherwise, with title, fact line and close in the header, a parent row and show-on-map row in the body, back walking places (iOS only if a scratch prototype proves it) and restoring each camera; forms are modals with platform Cancel/Save and an unsaved-changes guard, overlays are OS primitives except the toast and status pill, and layout depends on window size only.

**How the existing system works, per this plan.** The PWA draws its own tab bar and a rail from 768 px (`AppNav/`), and shows places in a sheet or desktop panel whose `SheetHeading` has a back control, a breadcrumb subtitle and a title; close calls `dismiss(exploreReturn)`, the map pads its camera by `sheetTop` and restores a history entry's saved view on back, and show-on-map sits in the action row under the header. Forms use `Form.svelte`'s task bar with `waitFor` and fingerprints, and its overlays are its own Modal, Dialog, toast (bottom, max 3, 5 s) and a status pill (250 ms delay, 200 ms linger) that also carries the feed's "N new" action and the map's search/filter dismiss. Settings sit behind a cog in the profile's scroll content and offer a theme switch, `InstallApp` and one language picker that sets the UI cookie and also writes `user_settings.contact_locale`, the language grnyte mails and pushes in. Grade colours live in `apps/web/src/lib/entities/grade/color.ts`; the app package and shared library do not exist yet (#1146, #1147).

Ruling on the paraphrases: both match the intent. "The language grnyte mails and pushes in" overstates the column's reach (P23).

### Claim table (round 1, grounding)

| Claim | Status |
|---|---|
| AppNav `items.ts`, `TabBar.svelte`, `NavRail.svelte`; tabs Explore, Feed, Profile; rail at 768 px | holds |
| `(shell)/+layout.svelte` mounts rail and tab bar | holds |
| Explore `Modal/*`, `sheetState.svelte.ts`, `SheetHeading.svelte`; camera padded by `sheetTop`; `dismiss(exploreReturn)`; desktop panel on the leading side | holds |
| Topo route `blocks/[id]/topos/[topoId]` | holds |
| `Form.svelte` task bar, `waitFor`, fingerprint | holds |
| Toast bottom, max 3, 5 s; pill 250/200 ms | holds (timings in `PillHost.svelte`) |
| `Modal/`, `Dialog.svelte`, `MoreMenu`, `ShareSheet`, `contextGesture` | holds |
| Settings cog in `ProfileHeader.svelte`; settings page has theme switch, language select, `InstallApp` | holds |
| Email language is a separate account setting in the PWA | contradicted (P15) |
| Violet `oklch(0.55 0.18 313)`; Space Grotesk headings | holds |
| Grade and status colours carry over from `grnyte.css` as plain values | missing source (P7) |
| Main spec headers matched by the MODIFIED blocks | holds |
| `add-native-app` 6.6, design 2, design 4 | holds |
| Expo SDK 58: native tabs path, 5-tab limit, iPad top bar, headless tabs experimental, Android formSheet limits, `useMaterialColors` hex, universal components, `Stack.Toolbar` | external, holds |
| Remaining external claims (HIG, Material, NN/g quotes, iOS 27, iPhone Duo, RN 0.89, `variant="prominent"`) | external, unchecked |

### Findings

| # | raised by | file:line | severity | claim | status | reason/evidence |
|---|---|---|---|---|---|---|
| P1 | reader | specs/interface/native-forms/spec.md:9 | major | "Finishing or cancelling returns to the opener" contradicts back-navigation (an add lands on the new thing) | fixed | Cancel returns to the opener, finishing follows back-navigation; scenario "Adding a route" added |
| P2 | reader | specs/navigation/back-navigation/spec.md:28 | major | ADDED back rule unconditional, map-sheet lets iOS have no history | fixed | back-navigation now owns only "close retires every place"; history stays in map-sheet |
| P3 | reader, grounding (G4) | specs/interface/confirmations/spec.md:5 | major | layout requirements not MODIFIED, main spec contradicts itself | fixed | both layout requirements MODIFIED to "In the web app" |
| P4 | reader | specs/navigation/native-tabs/spec.md:18 | major | coverage of the tab bar by overlays and the map sheet undefined; checklist item 5 has no intent | fixed | requirement lists modal overlays; map sheet keeps the bar (scenario); 1.3 item 5 states the intent, 1.4 returns it to the user if no option can |
| P5 | reader | specs/interface/native-forms/spec.md:9 | major | settings both modal and pushed | fixed | settings screen pushed in Profile; single-value settings forms are modals (spec, native-tabs, design 5) |
| P6 | reader | specs/interface/native-look/spec.md:55 | major | pill reduced to sync; PWA pill also carries screen offers | fixed | new requirement "The status pill carries everything screens offer through it"; design 8 and task 2.14 |
| P7 | reader, grounding (G1) | design.md:115 | major | colours already in `grade/color.ts`; dark ungraded; redpoint/project are roles; PWA would change | fixed | design 2 extends `color.ts`, PWA CSS untouched, roles mapped per platform; spec split; task 2.2 |
| P8 | reader | design.md:102 | major | the reference app unnamed; its formSheet cases not listed | fixed | defined as the reference app in Context; cases listed under Risks; checklist 1.3 covers each |
| P9 | reader | tasks.md:39 | major | 2.1 needs an out-of-repo prototype | fixed | section dropped; foldable check folded into 2.6 |
| P10 | reader | specs/navigation/native-tabs/spec.md:64 | major | notification-settings link has no task | fixed | task 2.10 |
| P11 | reader, grounding (G3) | design.md:184 | major | per-app language needs Android 13; SDK 58 supports Android 7 | fixed | D1: Android 13 minimum (spec, design 9, task 2.4) |
| P12 | reader | specs/navigation/map-sheet/spec.md:28 | major | show-on-map affordance and camera on back not reconciled with `map/camera-ownership` | fixed | action row carries show-on-map; new requirement "Going back to a place restores its camera"; design 6; 4.1 hands 6.6's camera check to 2.18 |
| P13 | reader | tasks.md:93 | major | copy plan contradicts proposal; `native_*` prefix; discard string exists | fixed | proposal Copy rewritten; existing prefixes; `form_leaveConfirm` reused; task 3.1 |
| P14 | reader | specs/interface/adaptive-layout/spec.md:39 | major | iPhone Duo scenario unverifiable | fixed | iPhone Duo Simulator added to 5.2 |
| P15 | grounding (G2) | design.md:188 | blocker | "email language stays, as in the PWA" contradicted: one picker writes both UI locale and `contactLocale` | fixed | D1: native gets an email and notification language select writing `contact_locale`; the PWA split is a separate change |
| P16 | grounding (G5) | tasks.md:57 | major | new files not marked create or modify | fixed | every section 2 task marks create or modify |
| P17 | reader | proposal.md:122 | apply-note | per-app language needs `localeConfig` and declared localizations | apply-note | under 2.9 |
| P18 | reader, grounding (A5, N2 dispute in round 2) | tasks.md (2.12, 2.14) | apply-note, then major on dispute | first: share PWA toast and pill constants; round 2: moving them changes the PWA with no web drive | fixed | notes now say use the values and do not move them in this change |
| P19 | grounding (A1) | tasks.md:96 | apply-note | `machine-translate` fills, it does not report | fixed | 3.1 verification rewritten |
| P20 | grounding (A3) | design.md (decision 4) | apply-note | NativeTabs icon `src` documents bundled images only | apply-note | under 2.7 |
| P21 | grounding (A4) | design.md:29 | apply-note | docs call the Android bar "Material Tabs"; "no rail" rests on the device check | apply-note | under 2.6 |
| P22 | grounding (A6) | tasks.md | apply-note | 3.2, 3.6, 3.7 bundle two edits | fixed | split into 2.3/2.4, 2.8/2.9/2.10, 2.11/2.12 |
| P23 | reader (R2-1) | design.md:205 | blocker | `contact_locale` claimed to cover every email; GoTrue mails are one English template (`apps/web/src/lib/email/templates.ts:8-12`) and there is no sign-in code mail | fixed | reach limited to grnyte-rendered push and mail; scenario and 2.9 use push and the re-auth code |
| P24 | reader (R2-2), grounding (N1) | design.md:206 | major | sign-up default reads `getLocale()` (cookie, then Accept-Language); the app sends neither, so a German sign-up stores `en` | fixed | task 2.9a sends `Accept-Language` from `lib/api.ts`, verified for de and en; scenario "Signing up in German" |
| P25 | reader (R2-3) | proposal.md:33 | major | until the web split ships, the web picker overwrites a language chosen in the app | reopened as P34 | `split-contact-language` ships before the first native build reaches testers (design 5, proposal, 0.2) |
| P26 | reader (R2-4) | specs/interface/native-look/spec.md:37 | major | Material 3 has no success role, iOS no tertiary colour | fixed | all four status colours are fixed values identical to the web on both platforms |
| P27 | reader (R2-7) | tasks.md:3 | major | 2.2 and 2.10 depend on `add-native-app` 3.1 and 7.2; 6.6 there depends on 2.18 | fixed | task 0.2 orders them |
| P28 | grounding (A7), reader (R2-5) | design.md:124 | apply-note | RN does not parse `oklch()` | apply-note | under 2.2 |
| P29 | grounding (A8) | design.md:120 | apply-note | grade foreground colours exist only in CSS | apply-note | under 2.2 |
| P30 | grounding (A9), reader (R2-6) | design.md:254 | apply-note | `ActionBar` is rendered by `AreaActions`/`BlockActions`, `EntityTools` is the tool list | fixed | design 6 wording corrected |
| P31 | grounding (A10) | tasks.md:57 | apply-note | `add-native-app` 3.1 names `buildGradeDonutSvg`, `color.ts` moves with it | apply-note | under 2.2 |
| P33 | reader (R3-1), grounding (A11) | tasks.md:6 | major | 0.2 misses 2.18 after `add-native-app` 6.1/6.4 and 2.9a after its 2.2/2.3 | apply-note | convergence stop: under 0.2 |
| P34 | reader (R3-2, reopens P25) | tasks.md:8 | major | the `split-contact-language` gate has no change, issue or task behind it; "testers" lacks "outside the team" | apply-note | convergence stop: under 0.2; the tracked item is decision D2 |
| P35 | reader (R3-3) | design.md:80 | apply-note | Non-Goals says server calls unaffected; 2.9a adds `Accept-Language` | apply-note | under 2.9a |
| P36 | grounding (A12) | tasks.md:103 | apply-note | 2.10 said "7.x" where 0.2 says 7.2 | fixed | 2.10 now names 7.2 |
| P32 | reader (R2-8) | specs/interface/confirmations/spec.md:25 | apply-note | iOS `Alert` has no tap-outside dismissal | apply-note | under 2.13 |

### Decisions for the user

- **D1 (P11, P15): the language rows in native settings.** Answered 2026-12-14: native follows the system's per-app language with Android 13 as the minimum and no in-app UI language switch (Android system dialogs and pickers would need special handling, regretted in the reference app); native settings get an "Email and notification language" select writing `user_settings.contact_locale`. The PWA keeps its UI language picker (browser default plus override, per W3C guidance) but it will write only the cookie, and gains its own email and notification language select: a separate change, `split-contact-language`.
- **D2 (P34): a tracked item for `split-contact-language`.** Answered 2026-12-14: tracked as GitHub issue #1256 (no OpenSpec change; the user chose an issue for a change this small).

## Foundations review (decisions 19 to 24, 2026-12-17)

Scope: the foundations added after the merge (design decisions 19 to 24, the foundations parts of the
proposal, specs `navigation/content-links`, `interface/error-reporting` and the `auth/app-links`
delta, `tasks.md` section 8), plus GitHub issues #1299 to #1312, the F3.4 edit of #1302, the F10.5 edit
of #1309 and the comment on #1278, and a check for personal data in all of them. A `blocker` anywhere
in the change still counts. Finding ids continue from P38.

### Rounds

- Round 1: snapshot `c153ac3dee7fbf2137ba23dd3ef4c30f7fa48638`, reviewers reader, grounding, security (all on opus). 3 decisions (P48 in part, P49, P50), 4 blockers and 12 majors: 13 fixed, 1 fixed in part; 9 apply notes written into tasks.md (P55 to P63). No personal data beyond P48.
- Round 2: snapshot `c906881778887541e2ac7523d21c7afd81cc9ea4`, reviewers reader (fresh), grounding, security. Security clean. Every fixed row confirmed except P48, reopened as P64 (the old #1310 text in its public edit history: a maintainer action, D6). 2 new majors fixed on round-1 lines (P65, P70); 4 apply notes (P66 to P69). Convergence stop: the remaining open items are decisions D3 and D6, not findings.
- Round 3: snapshot `da51715fc16e396d861f85d2748ae95bd28c03af` (D3 answered, D6 done, P64, P65, P70 and apply notes P66 to P69), reviewers reader (fresh), grounding, security. Clean: every fixed row confirmed, no personal data, 1 nit (P71, fixed).
- After round 3 (2026-12-17): #1312 split into the closed test (#1312) and production access with the first release (#1313), with the timing in design decision 21. Marked clean by the maintainer without another round.

### Paraphrases

Round 1 (reader):

- What this proposes: before the first native screen ships, settle six foundations. One Paraglide message catalogue moves into the shared library and each app compiles its own runtime; the app takes its language from the system and loads @formatjs polyfills for the four Intl APIs Hermes lacks, with list and compact-number helpers shared by both apps (19). Native folders are generated, a production (`rocks.grnyte`) and a development (`rocks.grnyte.dev`, dev stack only, via `APP_BUNDLE_IDS`) variant install side by side, versions come from `app-v*` tags, and old builds are retired only through `app_versions.required` (20). PR CI checks the app on Linux; a gated `release-app.yml` signs and uploads to TestFlight and Play internal via fastlane and attaches Hermes source maps to the GitHub release; Play uses an organisation account (else a personal one with a 15-20 tester closed test), and a demo region plus review account serve store review (21). v1 embeds `expo-updates` against a grnyte endpoint that always answers "no update" (22). Errors go through the Sentry SDKs (app now, PWA later) to a grnyte ingest that keeps only error events in `client_error_logs` (23). Content links map one-to-one to app paths: places open in the Explore sheet, unknown paths open in an in-app browser tab, signed-out links wait for sign-in, unsynced data is a plain 404, and the link list grows per screen with region pages by allowlist (24).
- How the existing system works, per this plan: the PWA keeps `messages/*.json` and `project.inlang` at the repo root with formatting helpers under `apps/web/src/lib/i18n/` and inline `Intl.ListFormat` / compact `NumberFormat` calls in profile and account-deletion views. The server names the app as the single constant `rocks.grnyte` in the link files, Apple audience checks and `APP_RETURNS`, and `APP_LINK_PREFIXES` claims `/areas`, `/blocks`, `/routes`, `/feed`, `/users`. Client errors arrive through the `logClientError` remote function (PWA, with per-page dedupe and a storm cap in `reportClientError`) and `/api/app/v1/client-errors` (app), and land in `client_error_logs` beside server errors, which `noteFailure` folds to one row a minute; the admin errors page groups rows by text. `app_versions.required` and `X-App-Version` already let the server refuse an outdated build.

Checked against intent: both match.

Round 2 (reader, fresh): matches round 1, adding the developer's local stack through ngrok, every reader of `APP_BUNDLE_ID` moving to `APP_BUNDLE_IDS`, the non-owner review account and testers' own accounts, app reports not linked to an account, the PWA keeping its reporter, routing of https links only, and not-found only after the first sync. Checked against intent: matches.

Round 3 (reader, fresh): matches round 2, with a personal Play account and non-trader declarations at both stores. Checked against intent: matches.

### Claim table

Round 1 (grounding), contradicted or missing only; every other claim holds (full table in the round's notes):

| Claim | Verdict | Row |
|---|---|---|
| The spec's folding matches `noteFailure` | contradicted | P41 |
| AGENTS.md lacks the native deploy-skew line | contradicted | P39 |
| An unused-key check exists | missing | P40 |
| F3.4 covers every reader of the bundle ID | missing | P45 |
| The link-file test can take region patterns as written | missing | P42 |
| A flush-loop test exists; `units.svelte.ts` has unit tests | missing | P47 |

### Findings

| # | raised by | file:line | severity | claim | status | reason/evidence |
|---|---|---|---|---|---|---|
| P39 | grounding, reader | design.md (d20), proposal.md, #1302 F3.3 | blocker | AGENTS.md already holds the native deploy-skew rule; F3.3 would duplicate it | fixed | AGENTS.md:127-136 at the snapshot. F3.3 dropped; d20 cites the existing rule; the new routes are recorded there (P58, P61) |
| P40 | reader, grounding | design.md:633 | blocker | no unused message-key check exists | fixed | clause removed |
| P41 | grounding, reader | spec interface/error-reporting:37,42; #1306 F7.1 | blocker | "one row noting how many" contradicts `noteFailure` | fixed | repeats.server.ts:11-24: spec, d23 and F7.1 now describe first row at once, count on the next repeat after the minute |
| P42 | security, grounding, reader | design.md d24; spec auth/app-links; #1309 F10.5 | major | Apple `*` spans `/`, so a string allowlist claims `/regions/new` and the ReauthStep pages | fixed | ordered Apple components (sub-pages, excludes, `/regions/*`), a test that matches sample paths, new scenario for an unlisted sub-page |
| P43 | security | spec navigation/content-links; d24; #1309 | major | scheme links reach the router; the browser fallback would open a planted `/auth?code=` | fixed | new requirement: only grnyte's https links routed, scheme links ignored, fallback URL from the origin plus path; auth/native-sign-in spec:76 |
| P44 | security, reader | design.md d21; #1311 | major | one shared review account reaches stores and paid testers; deletion by review | fixed | review account only in review notes, not owner, rotated, recreated; testers get own accounts (F12.3) |
| P45 | grounding, reader | design.md d20; #1302 F3.4; main specs auth/app-links:10, auth/native-handoff:71 | major | `APP_BUNDLE_IDS` misses `appleReauth.server.ts`, `appleSignInEvents.server.ts` and the Android return; no spec deltas | fixed | d20 lists every reader; `oauth/start` optional `appId`; deltas for app-links (configured IDs) and native-handoff (`<appId>:/auth`) |
| P46 | grounding, reader | #1309 F10.1; spec content-links scenarios | major | checks use route, profile and feed screens this change does not build; missing blocked-by #1272, #1291 | fixed | checks on `/blocks/1`, `/areas/1`; scenario uses a block; blocked by #1272, #1291 (and #1302, same files); P62 |
| P47 | grounding | #1300 F1.2; #1308 F9.1 | major | named tests do not exist | fixed | #1300 names the two real tests and adds units tests; #1308 adds a storm-cap test |
| P48 | grounding, reader | design.md d21, risks; proposal.md; #1310 | major | private business status and a request date published | fixed in part, decision | text and #1310 made neutral; imprint, published address and trader status: D3 |
| P49 | reader | design.md d23; #1308 | major | YAGNI: replacing the PWA's tested reporter with the Sentry SDK | fixed | D4 (b): the PWA keeps its reporter and sends the envelope format, no SDK |
| P50 | reader, security | design.md d23; #1307 F8.1 | major | crediting through a Bearer in transport headers cannot work for native crashes and goes stale; the route must verify it itself | fixed | D5: app reports are not linked to an account; the PWA's same-origin cookie still links |
| P51 | reader | design.md:239; #1278 | major | the register body lacks `bundleId` | fixed | d4 register body carries `bundleId`, refused unless listed; #1278 comment adds the check |
| P52 | reader | design.md d20; #1302 | major | "the dev stack" is undefined; links need a public origin | fixed | the developer's local stack through the ngrok domain #1276 uses |
| P53 | reader | spec content-links; d24; #1309 | major | not-found before the first sync | fixed | not-found only after the first sync, loading state before; new scenario; F10.3 on a fresh install |
| P54 | grounding | #1300 F1.3; #1308 | major | config rule: drive at 375x667 and 1280x800 | fixed | #1300 and #1308 drive both sizes |
| P55 | reader | #1300 | apply-note | moving messages leaves stale paths | apply-note | tasks.md 1.4 |
| P56 | security | #1302 | apply-note | dev client never distributed; prod refuses the dev ID | apply-note | tasks.md 8.2 |
| P57 | reader | #1304 | apply-note | build number on re-run, manual start without tag, export step | apply-note | tasks.md 8.4 |
| P58 | security | #1305 | apply-note | sign the no-update answer offline | apply-note | tasks.md 8.5 |
| P59 | security, reader | #1306 | apply-note | size cap after decompression | apply-note | tasks.md 8.6 |
| P60 | security | #1306 | apply-note | named fields only; folding key | apply-note | tasks.md 8.6 |
| P61 | reader, grounding | #1306 | apply-note | trailing slash, breadcrumbs, crawler filter, pathname, deploy-skew record | apply-note | tasks.md 8.6 |
| P62 | reader | #1309 | apply-note | on-device checks belong to the screen changes | apply-note | tasks.md 8.9 |
| P63 | reader, grounding | #1312, #1279 | apply-note | #1312 needs #1256 and freezes v1; #1279 after #1278 | apply-note | tasks.md 8.12; blocked-by links added |
| P64 | grounding, reader | #1310 edit history | major | P48 reopened: the 2026-12-17T08:02 revision of #1310 still shows the old wording publicly | fixed | D6: the maintainer deleted the revision on 2026-12-17; the history now holds only the neutral text (checked through the GraphQL `userContentEdits`) |
| P65 | grounding | review.md D3 | major | D3 named a private step of the maintainer | fixed | reworded to "the maintainer decides the route" |
| P66 | grounding | design.md d20; #1302 F3.4 | apply-note | Confirm with Apple's `client_id` "from the app that started the flow" has no stored app ID | apply-note | tasks.md 8.2: use the token's `aud` |
| P67 | reader, grounding | design.md d20; #1302; native-handoff delta; CONTEXT.md; app-links web credentials | apply-note | Apple App ID, dev scheme, start requirement fields, stale CONTEXT.md, webcredentials wording | apply-note | tasks.md 8.2 |
| P68 | grounding, reader | design.md d20; tasks 8.5, 8.6; AGENTS.md:127-136 | apply-note | AGENTS.md has no route list; the two routes take no `X-App-Version` | apply-note | tasks.md 8.6 |
| P69 | reader, grounding | spec content-links:23; #1309 Done when | apply-note | older builds and the link list; Done when vs P62 | apply-note | tasks.md 8.9; #1309 Done when updated |
| P70 | reader | #1302 F3.4 | major | F3.4 changes and checks push registration, which #1278 creates after it | fixed | push registration removed from F3.4; #1278 A4.2 owns the check |
| P71 | reader | design.md:762 | nit | "Android follows its account path" left over from two routes | fixed | "Android follows after the closed test" |

### Decisions for the user

- **D3 (P48):** answered 2026-12-17 after a legal fact check: a personal Play account, and non-trader declarations at Google and Apple. grnyte stays a private, non-commercial project; the imprint stays. The organisation account is decided against: it makes grnyte a business's app, with trader status, a public address and phone, and no way back to a personal account.
- **D4 (P49):** answered 2026-12-17: (b), the PWA keeps its reporter and sends the Sentry envelope format, with no SDK.
- **D5 (P50):** answered 2026-12-17: app error reports are not linked to an account.
- **D6 (P64):** done 2026-12-17: the maintainer deleted the old revision of #1310.

## Merged-plan review (task 9.1, 2026-12-17)

Scope: the edits recording #1264 (design decision 14, the `navigation/native-tabs` tab-bar rule, the
proposal's predictive-back line, risks, tasks 2.1) and one coherence check across the merged plan:
the feature areas, the shell (decisions 9 to 18) and the foundations (19 to 24) must not contradict
each other. Reviewers: reader (fresh) and grounding. Finding ids continue from P71.

### Rounds

- Round 1: snapshot `41a042d14515180d5528573c09c4220b617738a8`, reviewers reader (fresh), grounding. 1 blocker (fixed), 3 majors (decisions D7 to D9, all answered, D8 after probes on iOS and Android), apply notes and nits fixed in the text or the issues. No personal data. Marked clean by the maintainer's choice of a single scoped round.
- Task 9.1 is done.

### Findings

| # | raised by | file:line | severity | claim | status | reason/evidence |
|---|---|---|---|---|---|---|
| P72 | reader, grounding | design.md:533-764 | blocker | the #1264 edit duplicated decisions 10 to 14; the second decision 14 was the stale pre-prototype text | fixed | the duplicate removed; decision 14 keeps the result and its own alternatives |
| P73 | reader | native-tabs spec; d14; d24; content-links; map-sheet | major | where a route page opens is undecided, and "the tab bar stays below the route page" fails once the sheet covers the bar | decision | D7 |
| P74 | reader, grounding | d14; content-links; native-push; #1309 | major | a link or notification that switches tabs while a sheet is open is undefined | decision | D8 |
| P75 | grounding | d14; map-sheet and adaptive-layout specs; #1272 | major | the switch between sheet (a route) and panel (a view) on resize or fold is not designed | decision | D9 |
| P76 | reader, grounding | design.md:72-73; risks; proposal:74-81 | apply-note | stale Context, risks and proposal hedges after #1264 | fixed | text updated; the open quirks moved to #1272's checks |
| P77 | reader, grounding | d14; #1272 | apply-note | the keyboard was tried only at full height | fixed | d14 says so; #1272 comment adds the half-height check |
| P78 | grounding | d17; #1266 | apply-note | predictive back off missing from the app config | fixed | d17 lists it; #1266 comment adds the manifest check |
| P79 | reader, grounding | #1272 | nit | "as chosen in 1.4" is stale; the backup sheet was not in d14 | fixed | #1272 comment; the backup is dropped, since option A does what the plan needs |

### Decisions for the user

- **D7 (P73):** answered 2026-12-17: a route page is a full page pushed on Explore over the map and sheet, as in the PWA.
- **D8 (P74):** answered 2026-12-17 after an iOS probe: the sheet belongs to Explore. iOS presents it over the whole tab view, so the app closes it, keeping its places and height, before another tab or a full page shows, and reopens it on return (option (a), as the reference app does). Android, probed the same day, already keeps the sheet in Explore and shows pushed pages above it, with no close and reopen.
- **D9 (P75):** answered 2026-12-17: the current place moves across and stays open; its back history starts over.

## Guidebook review (task 9.5, 2026-12-19)

Scope: the guidebook additions (design "The guidebook screens" and decisions 25 to 38, the edits to
decisions 14 and 16, goals, non-goals and risks; the specs `interface/screen-building-blocks` and
`guidebook/native-screens`; the proposal's guidebook sections; tasks 7.2, 9.2 to 9.5 and section 10)
and the prototype they cite, `prototypes/mobile-shell/` (commit `2c809d98`, rebased and amended to `7eaf192e` before round 2, and to `c01835d4` with the D15 bar; the probe thumbnails later moved to a generator script, now `c52b1065`). Reviewers also check the
plan and the prototype for personal data and client names, since the repository is public. Finding
ids continue from P79. Security not triggered: the additions name no auth, hook, server or schema path.

### Rounds

- Round 1: snapshot `ff0e00bd1931a8bea9e179fcc07ccbcbd3cba4d4`, reviewers reader (fresh), grounding (both opus). 3 blockers and 9 majors fixed, 2 majors to decisions (D10, D11), apply notes and a nit fixed in the text. Personal data: the plan and the prototype are clean; two older review rows named an outside company and a client project (P87).
- Round 2: snapshot `73fa46ae3bf2da42c0acb16658e381b266d6f41f` (after D10 to D14 and a rebase onto `origin/develop`), reviewers reader (fresh), grounding (resumed). P81, P82 and P96 reopened in part and fixed (P99, P103, P106); 2 blockers and 4 majors fixed, apply notes and nits fixed in the text. No personal data.
- Round 3: snapshot `603ad2111bc8e349e51e6f0f2c275d71c75d6ad9`, reviewers reader (fresh), grounding (resumed). Grounding clean apart from 2 apply notes. Reader: P91 and P109 reopened (P116, P117) and one new major on task order (P119), all fixed after the round; apply notes and nits fixed. No personal data. Cap reached (3 rounds).
- Closed 2026-12-19 by the maintainer's choice (a): the round-3 fixes align spec wording and task order with decided points and are accepted without a fourth round. Review marked clean.
- Round 4 (scoped to the round-3 fixes and D15): snapshot `120fdf4aa86bd2a8c91589b24820c94b7a4810f2`, reviewers reader (fresh), grounding (resumed). Grounding clean; P116 to P124 confirmed. Reader: two majors on round-3 wording (P125, P126), fixed in the text without changing a decision, so closed by the convergence stop; an apply note and a nit fixed. No personal data. Review marked clean.

### Findings

| # | raised by | file:line | severity | claim | status | reason/evidence |
|---|---|---|---|---|---|---|
| P80 | grounding | design.md d26, proposal | blocker | sibling order does not come from `siblingNav.ts`; it only steps over an ordered list and holds DOM helpers | fixed | `siblingNav.ts:30-53`; d26 names each screen's order (`areaList`, `block/order.ts`, `orderRoutesByTopo`), only `toSheetNav` moves, wrap kept |
| P81 | grounding, reader | design.md d36, d37, native-screens spec | blocker | the routes list search is `applyTextFilters` (name or description, ILIKE, sort kept), not search scoring | fixed (round 2: the client rule is `matchesText`) | `apps/web/src/lib/sync/filters.ts:18-23` (moved from `apps/web/src/lib/zero/` upstream); d36, d37, spec and proposal now say so |
| P82 | grounding, reader | design.md d30, spec, task 10.6 | major | the PWA resolves `!type:id!` references on the client before the plugins; the plan had no resolver | fixed (round 2: rules corrected, P99) | `Markdown.svelte:21-34`, `references.svelte.ts`; d30 adds the app resolver over PowerSync, 10.6 checks bare tokens; marked unprobed |
| P83 | grounding, reader | design.md d25, proposal, task 10.1 | major | `icons.ts` imports Svelte components and cannot move; Lucide has no filled variants | fixed | `icons.ts:1-12`; the list holds names only, each client its map, AGENTS.md icon line in 10.1, active states need symbols |
| P84 | grounding | tasks.md section 10, 7.2 | major | tasks mark no files, most lack a check, 10.4 and 10.14 bundle two decisions, 7.2 is unbounded | fixed | each task names create, modify or port and a check; 10.4 split (10.5), 10.14 split (10.15); 7.2 bounded to one issue split per page |
| P85 | grounding, reader | tasks.md 10.13 | apply-note | strings named in files #1300 moves, and after the screens | fixed | section 10's lead: each screen adds its strings to the shared catalogue; 10.16 holds the shared ones |
| P86 | grounding | screen-building-blocks spec:66 | apply-note | a creator never sees report (`canReport`), "also holds" implies it | fixed | scenario says "but not report"; d27 states it |
| P87 | grounding, reader | review.md:74, :164 | blocker | an outside company and a client project named in a public file | fixed | both rows reworded; older commits still hold them, see D12 |
| P88 | reader | map-sheet spec back requirement vs d26 | major | sibling steps replace, but map-sheet says back returns to the previous place; PWA deviation unlisted | fixed | map-sheet back requirement excludes sibling steps; d26 lists the PWA deviation |
| P89 | reader | d32 vs d21 | major | failing every release while gaps remain blocks all tester builds until three later changes | fixed | D10: d32, the spec and 10.5 gate production releases only |
| P90 | reader | native-look spec vs d26, d27 | major | the spec still requires a toolbar more menu and allows no custom pill | fixed | native-look overlay requirement names the action-row menu and the iOS pill |
| P91 | reader | d26, spec | major | the pill on route pages with a tab bar, and in the tablet panel, is undefined | fixed (round 3: map-sheet spec aligned, P116) | D11, D14: d26 places it per context; native-tabs spec and d12 updated |
| P92 | reader | d26, spec | major | the primary action disappears with fewer than two siblings and appears late while they load | fixed | d26: the action does not depend on siblings, chevrons fade in after `summaryOf`; new scenario |
| P93 | reader | d27 | apply-note | "design boards" are not in the repo | fixed | d27 holds the per-screen, per-role table |
| P94 | reader | d24, content-links, app-links vs d33 parking | major | parking is a place but not a content link | fixed | d24, content-links and app-links name parking; task 10.10 adds `/parking` |
| P95 | reader | d37 | apply-note | move list misses permission, save and distance helpers; sibling wrap undecided | fixed | d37 lists them; d26 keeps the wrap |
| P96 | reader | tasks, proposal, d25, d28, d35 | apply-note | blocked-by links, reduced motion, null image sizes, position age, symbol paths | fixed | tasks 10.8 to 10.15 blocked-by and apply notes; d26 reduced motion; d25 generator reads symbol paths |
| P97 | reader | d36 vs d35 | apply-note | d36 made the Distance sort unreachable before asking | fixed | d36: offered until denied or approximate, choosing it asks |
| P98 | reader | d38, screen table | nit | done criteria and placement prose did not fit pages and the routes list | fixed | d38 and the table prose reworded |
| P99 | grounding | design.md d30, task 10.6 | blocker | the resolver rules contradicted `references.svelte.ts:83-97` (loading emits nothing; authoritative answer tombstones offline) | fixed | d30 states the three phases; 10.6 tests them |
| P100 | grounding | tasks.md 10.16 | blocker | `machine-translate` fills gaps and reports nothing | fixed | 10.16 checks key parity between the catalogues |
| P101 | grounding | tasks.md 10.3 | major | 10.3 also edited #1267's and #1255's tab bars without blocked-by links | fixed | new 10.17 blocked by #1267, #1255 and 10.3 |
| P102 | grounding | d37, proposal | apply-note | `formatMetres` reads the PWA's locale and unit state; only `haversineMetres` and `pickDistanceUnit` are pure | fixed | d37 says it moves with those passed in |
| P103 | reader | d36, d37, 10.11 | apply-note | the client search rule is `matchesText` (`apps/web/src/lib/powersync/text.ts`), not the Zero query builder | fixed | d36, d37 and 10.11 name it |
| P104 | reader | proposal.md:134 | nit | "kept out of every release" after D10 | fixed | "production releases" |
| P105 | reader | design.md:639 (d16) | nit | "toast and pill are the only custom overlays" omits the iOS sibling pill | fixed | d16 names it |
| P106 | reader | tasks 10.8, 10.12, 10.13 | apply-note | blocked-by links missing (P96 reopened) | fixed | 10.8, 10.10 to 10.13 list theirs, 10.14 included |
| P107 | reader | d26, d24 | major | a route link opens on the showing tab, but d26 placed the route pill only on Explore | fixed | d26 covers a route page on any tab (shared screen); 10.12 creates it shared and checks a link from Feed |
| P108 | reader | d26 vs screen-building-blocks spec | major | the compact accessory form drops next and the position the spec requires | fixed | the spec allows a compact form with both chevrons and the primary action; d26 matches |
| P109 | reader | d26, native-tabs spec | major | no placement for the route pill at expanded widths | fixed (round 3: one rule by tab bar position, P117) | d26: iPad uses the glass capsule (top tab bar), Android keeps the rail with the toolbar at the bottom; unprobed, checked in 10.17 |
| P110 | reader | tasks 10.17, d26 | apply-note | "Android navigation bar" reads as the system bar | fixed | "tab bar (grnyte's Material navigation bar)" |
| P111 | reader | d36 | apply-note | Distance needs blocks with coordinates (`blockGeo`) | fixed | d36 says so |
| P112 | reader | d26, d37 | apply-note | `summaryOf` has no source for the app | fixed | d37: from #1147's PowerSync resources |
| P113 | reader | tasks section 10 lead | apply-note | the sweep omits `lint:health` | fixed | added |
| P114 | reader | tasks.md:118 | nit | 9.4 and 9.5 swapped | fixed | |
| P115 | reader | design.md:656-660 | nit | the Android 7 line under the iOS bullet | fixed | moved |
| P116 | reader | map-sheet spec:83, :93 | major | the route page "with the tab bar" contradicts D11 on Android (P91 reopened) | fixed | requirement and scenario name the Android toolbar |
| P117 | reader | native-tabs spec, d26 | major | the spec's iOS accessory and Android hide rules contradict d26's wide placements, and "iPad" reads the device (P109 reopened) | fixed | one rule by where the tab bar is (iOS size class, Android 840 dp), two new scenarios |
| P118 | reader, grounding | d37, 10.3 | apply-note | `summaryOf` and `QueryPhase` are not delivered by #1147 (P112 reopened, G13) | fixed | d37 extracts `QueryPhase`, `summaryOf`, `expectingMore` into the library; 10.3 lists it |
| P119 | reader | tasks 10.12, 10.17 | major | 10.17 needs the route page 10.12 creates, but 10.12 was blocked by 10.17 | fixed | 10.17 is blocked by 10.12 |
| P120 | reader | d26 | nit | the tablet check sits in 10.17, not the route page issue | fixed | |
| P121 | reader | tasks 10.8 to 10.13 | apply-note | distance line (10.15) and `notYet` (10.5) missing as blockers | fixed | added |
| P122 | reader | 10.13, design intro | apply-note | ascents links also open on the showing tab | fixed | 10.13 creates the ascents screen shared; intro reworded |
| P123 | grounding | d26, 10.17 | apply-note | the compact form with both chevrons was not probed | fixed | 10.17's check covers the fit |
| P124 | reader | d30, 10.6 | nit | the `unavailable` phase also leads to "unavailable" | fixed | named |
| P125 | reader | native-tabs spec:18, design.md:1093, map-sheet spec:83 | major | "below 840 dp" and "compact window" misdescribe when Android shows the bottom bar (the rail needs 480 dp height too) | fixed | all three say "while the tab bar is the bottom bar" |
| P126 | reader | design.md:1090-1092, native-tabs spec | major | the size class alone misplaces the bar on a large iPhone in landscape, whose tab bar stays at the bottom | fixed | the rule follows where UIKit places the tab bar; iPhone landscape scenario; 10.17 checks it |
| P127 | reader | design.md:1103 | apply-note | a page-bottom bar on a wide iPad spans the full width | fixed | capped at d17's readable width; apply note in 10.17 |
| P128 | reader | d26, proposal, spec | nit | "beside" is true on Android only | fixed | "with", inside the bar on iOS |

### Decisions for the user

- **D10 (P89):** answered 2026-12-19: production releases only; tester builds go out with the not-built-yet notices.
- **D11 (P91):** answered 2026-12-19 after reading the guidelines and an iOS probe: on the route page iOS attaches the pill to the tab bar as its bottom accessory, Android hides the navigation bar and shows the floating toolbar (Material 3's toolbar rule); in the tablet panel the pill sits at the panel's bottom.
- **D13 (from D11's probe):** answered 2026-12-19: the app requires iOS 26 (decision 17).
- **D14 (from D11's probe):** answered 2026-12-19 after a probe: the tab bar minimizes on scroll only while the route accessory shows.
- **D12 (P87):** the outside company's name is in `fd3414b4`, already on `origin/develop`; the client project's name is in `ff67530c`, not pushed yet, so it can still be removed from history before the push. Answered 2026-12-19: `develop` rebased onto `origin/develop` and the shell plan commit amended (now `5d25c3f0`) without the client name; the pushed commit stays.
- **D15 (raised by the maintainer after testing, 2026-12-19):** the iOS pill had two shapes, split capsules in the sheet and the system's full-width accessory bar on the route page. Answered: one shape everywhere, the accessory's; decision 26 and the `interface/native-look` spec updated. This edit came after the clean review, so the status is stale.
