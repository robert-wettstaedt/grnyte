# Plan review: add-native-app

Status: stale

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
| P11 | reader | design.md:124,136,46 | apply-note | undefined terms (w63 hook, `resume()`, #1238 levers) | fixed | Context defines `resume()` and the levers; the w63 reference is replaced by the behavior |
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
