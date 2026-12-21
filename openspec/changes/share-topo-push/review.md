# Plan review

Status: clean (2026-12-21)

Reviewers: reader, grounding, security. Snapshots: round 1 `69843b6ec`, round 2 `7be9a8ee5`, round 3 `86fc91f49`.

## Round 1

**What this proposes** (reader): The change moves pure code from the web app into `@grnyte/shared`: the topo path module plus its parser, the push message contract, the notification-type table, and `pathnameFor`. It adds one new function, `channelFor`, which names an Android channel and has no caller yet. Point ids stop using `crypto`, the notification type union comes from the library's own table, and push timing stays in the web app. Users should see no change.

**How the existing system works, per this plan** (reader): `path.ts` writes and draws paths, while `mapper.ts` parses them and gives each point a random id. The editor relies on those ids being unique across a photo's lines. `push.ts` mixes the message shape with the cron timing. `sourceType.ts` is a trait table tied to the database enum, and `schema.ts` reads one constant from it for an RLS policy. The service worker checks each push with `isPushPayload`.

Security: no findings.

## Round 2

**What this proposes** (reader): The change moves pure code from the web app into `@grnyte/shared` so the native app can reuse it. That code is the topo path model with its parser, the push payload with its arrival check and tags, the notification-type trait table, and `pathnameFor`. It adds one new function, `channelFor`, which maps each push source to an Android channel; only tests call it for now. Point ids become `String(Math.random())`, because React Native has no `crypto`. The notification type union comes from the library's own table, and push timing stays in the web app. Nothing a user sees, stores or receives changes. A sweep of tests, a production build, UI drives and one real test push is meant to prove that.

**How the existing system works, per this plan** (reader): `path.ts` writes and draws topo paths, while `mapper.ts` parses them and gives each point a random id. The editor needs those ids to be unique across all lines of a photo. Without `crypto`, the parser's `try` swallows the error and every topo comes out empty. `push.ts` mixes the message shape, which the service worker checks on arrival, with the timing the cron uses. `sourceType.ts` is a trait table tied to the database enum at compile time. `schema.ts` reads `OUTLIVES_MEMBERSHIP` from it for a row-level security policy, and drizzle-kit and `tsx` load that file outside Vite.

Grounding and security: clean. #P1 and #P3 confirmed fixed.

## Round 3

**What this proposes** (reader): The change moves pure web-app code into `@grnyte/shared`, so the native app does not have to rewrite it. That code is the topo path model with its parser `convertPathToPoints`, the push payload with its arrival check and tags, the notification-type trait table, and `pathnameFor`. It adds one new function, `channelFor`, which maps a notification type, the digest, the test push, admin alerts and uploads to an Android channel. Only tests call it for now. Point ids become `String(Math.random())`, `NotificationSourceType` in the library is derived from its own table, and push timing stays in the web's `push.ts`. Nothing a user sees, stores or receives should change. Moved tests, an empty `generate:drizzle`, a production build, UI drives and one real test push are there to prove it.

**How the existing system works, per this plan** (reader): `path.ts` writes and draws topo paths, while `mapper.ts` parses them and gives each point an id from `crypto`. Its `try` swallows errors, so without `crypto` every topo comes out empty. The editor finds points by id across all lines of a photo, so ids must be unique per photo. Most pushes are directed (one notification row) or the digest. Admin alerts and the test push have no row: alerts have their own tag and the test push reuses the digest's. The service worker checks every push with `isPushPayload`. `sourceType.ts` is tied to the database enum at compile time, and `schema.ts` reads `OUTLIVES_MEMBERSHIP` from it for a row-level security policy, in a file that drizzle-kit and `tsx` load outside Vite.

All three reviewers clean. #P4 and #P5 confirmed fixed.

## Claims (grounding, round 1)

| Claim                                                                                                    | Result                           |
| -------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Shared package: raw TypeScript, no build, its AGENTS.md rules, `URL` the only web global                 | holds                            |
| `path.ts` is pure and imports only `TopoPoint`; the parser sits in `mapper.ts`; the path tests use both  | holds                            |
| With no `crypto` every topo comes out empty                                                              | holds, by reading                |
| The editor finds points by id across lines and keeps the parser's ids for stored lines                   | holds                            |
| `push.ts` holds message and timing; the test mocks it to lower two limits                                | holds                            |
| `sourceType.ts` is pure, and its `satisfies` forces new enum types                                       | holds                            |
| drizzle-kit and `tsx` load the shared package from `schema.ts`                                           | holds, probed: no schema changes |
| `pathnameFor` is pure                                                                                    | holds                            |
| `sw.ts` checks each push with `isPushPayload` and has its own build                                      | holds                            |
| `String(Math.random())` is already the fallback                                                          | holds                            |
| A type the library lacks fails at `sourceTraits`; one the database lacks fails at the column comparisons | holds, probed                    |
| Test push uses the digest tag and opens `/settings`; unknown types are `directed`                        | holds                            |
| Channels match `add-native-app` decision 4                                                               | holds                            |
| No test covers the service worker's bundle                                                               | contradicted, #P1                |
| Importer lists and `x-paths` cover every importer                                                        | holds                            |

## Findings

| #   | Raised by         | Place                 | Severity   | Claim                                                                                                              | Status     | Reason                                                                       |
| --- | ----------------- | --------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------ | ---------- | ---------------------------------------------------------------------------- |
| #P1 | grounding         | design.md, decision 6 | blocker    | `sw.size.test.ts` tests the built worker and skips without a build, so the sweep could pass without it             | fixed      | Decision 6 corrected; 4.1 runs it after the build and checks it did not skip |
| #P2 | reader, grounding | tasks.md 2.1          | apply-note | Two comments go stale, one outside `x-paths`                                                                       | apply-note | Note under 2.1; `x-paths` widened                                            |
| #P3 | reader            | tasks.md group 1      | apply-note | The no-`crypto` test proves the bug only if written before the move                                                | fixed      | The "Test first" line says where and when                                    |
| #P4 | reader            | design.md             | apply-note | "digest", "directed" and "queue-only" are not defined                                                              | fixed      | Defined in Context                                                           |
| #P5 | reader            | design.md, Context    | blocker    | The definition added for #P4 says every push is directed or the digest; admin alerts and the test push are neither | fixed      | Sentence corrected; no task changes                                          |
