# Tasks

Server tests run in `apps/web` with `npx vitest run --project server <files>` against a throwaway database.

## 1. FCM sender

Seam: `sendDevicePush(device, payload)`, with `fetch` answering for Google's token endpoint and `messages:send`.
It catches the request FCM receives and what each answer does to the row; it misses whether a phone shows it.

Test first, one at a time, in `apps/web/src/lib/entities/feed/notification/push/device/fcm.server.test.ts` (create).

To remove: the comment on `SENDERS` and the header of `push.server.test.ts` both say no transport has a sender.

- [x] 1.1 `packages/shared/src/push/payload.ts` (modify): the optional `channel`. `testPush.server.ts` (modify) sets it for the test payload.
- [x] 1.2 `push/device/fcm.server.ts` (create) and its line in `SENDERS`. Verify against the stand-in: the assertion is signed by the service account for the messaging scope, the message carries the token, title, body, `tag`, `channel_id`, `notification_count` and `data.pathname`, and optional fields that the payload lacks are left out.
- [x] 1.3 Verify two sends ask for one access token and a send after its lifetime asks for a new one.
- [x] 1.4 Verify an `UNREGISTERED` answer deletes the row, and that another refusal (a bare 404 included) keeps the row and records the row id without the token. Seen red by dropping the delete.
- [x] 1.5 Verify an unset `FCM_SERVICE_ACCOUNT` sends nothing, answers `false` and records that once. `apps/web/.env.example` (modify) names the variable.

## 2. Verification sweep

- [x] 2.1 Over the touched paths: `npx prettier --write`, `npx eslint`, the push tests, the typecheck, `npm run lint:unused`, `lint:duplication` and `lint:health`. Verify all clean.
