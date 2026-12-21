# Tasks

Every new test is seen red once by breaking the code it covers. "Shared tests" means `npx vitest run` in
`packages/shared`; "web tests" means `npx vitest run --project browser <files>` in `apps/web`, or
`--project server` for `*.server.test.ts`. Web paths are relative to `apps/web/src/lib/entities/`. Each group's
"Test first" line names what is written and seen red before the code.

## 1. Topo path model

Test first, in the web's `mapper.test.ts` before anything moves: `convertPathToPoints` with the `crypto` global
removed returns the points of `M0.2,0.8 L0.7,0.2 Z`, red because today's code returns none. Change the id there, then
move. A second test, that two parsed paths share no point id, is seen red by using the point's index. The other moved
tests stay green.

To remove: nothing beyond what moves. `convertPathToPoints` and `TopoPoint` leave no re-export behind.

- [x] 1.1 Add `./topo/*` and `./push/*` to `exports` and the matching `#` entries to `imports` in `packages/shared/package.json` (modify). Verify with 1.2: its test imports through `#topo/path`.
- [x] 1.2 Move `guidebook/topo/lines/path.ts` and its test to `packages/shared/src/topo/` with `git mv`. Add `TopoPoint` from `model/dto.ts` and `convertPathToPoints` from `model/mapper.ts` with its tests, and give points the id in design 2 (modify). Verify the shared tests and `npm run check` in `packages/shared` pass.
- [x] 1.3 Point every importer of the moved names at `@grnyte/shared/topo/path`: `guidebook/topo/` (`editor`, `lines`, `model`, `view`, `write`), `guidebook/route/model/dto.ts`, `feed/event/change/change.ts`, `RouteRow` and its story, the topo editor route and its test, and the three scripts and one test under `apps/web/src/lib/infra/db/scripts/migrations/` (modify). Verify the web typecheck, the topo, route and change tests, and `fix-topo-point-order.test.ts` pass.

## 2. Push contract

Test first: the channel table in 2.4, one row at a time, its expected channels taken from `add-native-app`
decision 4. The moved tests stay green.

To remove: the old `row/sourceType.ts` path and the moved names in `push.ts` and `dispatch.ts`, with no re-export.

- [x] 2.1 Create `packages/shared/src/push/payload.ts` with the message half of `feed/notification/push/push.ts` and move its tests (`tags`, `isPushPayload`) beside it; `push.ts` keeps the timing and a header that says so. Update `sw.ts`, `push.server.ts`, `testPush.server.ts`, `adminAlert.server.ts`, `digestRun.server.ts` and `directed.server.ts` (modify). Verify the shared tests, `push.test.ts`, `push.server.test.ts` and `notifications.server.test.ts` pass.
  - Apply note: two comments go stale. `push.server.test.ts` says `push.test.ts` covers `isPushPayload`, and `apps/web/src/lib/ui/pwa/worker/serviceWorkerMessages.ts` names the old path as what `sw.ts` imports.
- [x] 2.2 Move `feed/notification/row/sourceType.ts` and its test to `packages/shared/src/push/` with `git mv`. The type comes from the table (design 4), and the test lists the types from a `Record<NotificationSourceType, true>` instead of the database enum. Update the importers, `schema.ts`, `streams.server.test.ts`, and in `feed/notification/` `queries.ts`, `delivery.server.ts`, `directed.server.ts`, `dispatch.ts`, `caption.ts` and `notification.server.ts` (modify). Verify the web typecheck passes, that it fails when a type is taken out of the table and when a queue-only type the database lacks is added to it, and that `npm run generate:drizzle` reports no changes.
- [x] 2.3 Move `pathnameFor` from `feed/notification/inbox/dispatch.ts` to `packages/shared/src/push/pathname.ts` with its tests, and update `directed.server.ts` (modify). Verify the shared tests and `dispatch.test.ts` pass.
- [x] 2.4 Create `packages/shared/src/push/channel.ts` and its test (create) as design 5 describes: one table with every notification type, then `digest`, `test`, `admin`, `uploads`, and an unknown type. Verify it is red when one type's `push` trait changes.

## 3. Plans

- [x] 3.1 In `openspec/changes/add-native-app/design.md`, name the new files where it cites `push.ts`, `pathnameFor`, `sourceType.ts` and `path.ts`, and `channelFor` in decision 4 (modify). Verify `openspec validate add-native-app` passes and each named file exists.

## 4. Verification sweep

- [x] 4.1 Over the touched paths: `npx prettier --write`, `npx eslint`, the shared tests, the web `browser` and `server` projects, both typechecks, `npm run lint:unused`, `lint:duplication` and `lint:health` (`npm run lint:baseline` only for entries the moves made stale), a production build, and after it `npx vitest run src/sw.size.test.ts` in `apps/web`. Verify all clean, that the size test ran instead of skipping, and that the built `sw.js` holds the payload check.
- [x] 4.2 Run the shared mutation tests over the new modules. Verify the survivors are listed under this task, for the pull request to copy.
  - `channel.ts` and `pathname.ts`: none. `payload.ts`: the literal of `DIGEST_TAG`, which its test leaves open on purpose. `sourceType.ts`: the `sort()`, since the table is already in order. A hand check in review adds the `row` trait: flipping it for any type stays green here, as it did before the move, and the web's `caption.test.ts` covers it for some types only.
  - `topo/path.ts`: 72 survive and 53 have no test here, all in code that moved unchanged. Most sit in `parsePathTokens`, `tokenRegex` and `topMarkerD`, which only the web's scripts and components exercise, and in the exact numbers of `buildLine` and `smoothPath`.
- [x] 4.3 Drive at 375x667 and 1280x800: a block's topo with several lines, a route row's topo thumbnail, a feed card with a redrawn line, and the topo editor (drag a point where two lines meet, save, reload). Verify each looks as before with no console errors.
- [x] 4.4 Run the built `sw.js` with the payload the test push sends, and fire the tap. Verify it shows the notification and goes to `/settings` with the app closed and with it open, and that a malformed payload is refused.

## Discovered

- [ ] [you] Send the test push from settings to a real device and tap it: granting the notification permission needs a person. Verify the notification shows and opens `/settings`.

## Workflow follow-up

- Tell #1263 when this has merged: its queue entries import `convertPathToPoints` from the library.
