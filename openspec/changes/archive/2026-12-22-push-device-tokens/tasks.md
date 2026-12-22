# Tasks

Server tests run in `apps/web` with `npx vitest run --project server <files>` against a throwaway database.

## 1. Table

To remove: nothing. `deleteAccountRows` and the account deletion need no new line, the foreign keys cascade.

- [x] 1.1 Add `device_push_tokens` to `apps/web/src/lib/infra/db/connection/serverOnly.ts` (modify) per design decision 8, without `last_seen_at`, its comment naming the replica's plaintext copy, and generate its drizzle migration. Verify the migration applies on a throwaway database, `zql-schema.gen.ts` and the PowerSync schema are unchanged, and `streams.server.test.ts` asserts no stream syncs the table. Seen red by adding the table to a stream.
- [x] 1.2 Coordinate the migration number: another open branch (#1373) also adds migrations after `0159`. Whichever merges second renumbers.

## 2. Register and unregister

Test first: `apps/web/src/routes/api/app/v1/push/push.server.test.ts` calls the three handlers on Postgres as a Bearer caller. Red before the routes exist.

To remove: nothing.

- [x] 2.1 `apps/web/src/lib/entities/feed/notification/push/device/tokens.server.ts` (create): register, unregister and the read that drops rows of ended sessions.
- [x] 2.2 `push/register/+server.ts` and `push/unregister/+server.ts` (create) through `appEndpoint`, with their `V1` entries (first build recorded on each) and `v1.contract.json` (modify). Verify over the handlers: first registration, token rotation on the same installation, a token moving to the account now registering it, a second installation on the same session replacing the first, an app ID outside `APP_BUNDLE_IDS` refused with no row stored, an `apns` registration without its environment refused, unregister by token without a Bearer, unregister by Bearer alone, unregister with neither refused, and no answer containing a token or installation id. Seen red by dropping the delete of the other row holding the token.

## 3. Test push

Test first, in the same file, the sender mocked.

To remove: the payload built inline in `testPush.server.ts` moves into one function both test sends use.

- [x] 3.1 `push/device/send.server.ts` (create): one payload to one installation by its transport, no sender registered yet. `push/test/+server.ts` (create) with its `V1` entry. Verify the sender gets only the calling session's row of the named installation, never the caller's other installation or another account's, and that the web's `sendTestPush` tests pass unchanged. Seen red by dropping the session filter.

## 4. Account deletion and session end

- [x] 4.1 Verify `delete.server.test.ts` (modify) deletes a `device_push_tokens` row with the account, and that after another session's row in `auth.sessions` is gone (what "Sign out other devices" and a password change do) the read returns only the live session's row and has deleted the other. Seen red by dropping the session filter from the read.

## 5. Verification sweep

- [x] 5.1 Over the touched paths: `npx prettier --write`, `npx eslint`, the push, contract, gates, deletion and streams tests, the typecheck, `npm run lint:unused`, `lint:duplication` and `lint:health`. Verify all clean.
