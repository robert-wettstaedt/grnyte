# Tasks

Server tests run in `apps/web` with `npx vitest run --project server <files>` against a throwaway database.

## 1. Sender

Test first: `apps/web/src/lib/entities/feed/notification/push/device/apns.server.test.ts` sends to a local
HTTP/2 stub. Red before the sender exists.

To remove: the comment on `SENDERS` saying no transport has a sender.

- [x] 1.1 `push/device/apns.server.ts` (create) and its `apns` line in `SENDERS` (`send.server.ts`, modify). Verify against the stub: the path, headers and body, a tag over 64 bytes sent hashed, the provider JWT verifying against the key and reused on the second send, the host following `apns_environment`, 410 deleting the row, `BadDeviceToken` recorded with the row id and without the token and the row kept, nothing sent while the key is unset, and a stub that never answers ending in `false` with its connection replaced on the next send, without failing a send still open on that connection, three sends at once on a new connection that allows one stream all delivered, and a token escaped in the path. Seen red for the 410 path by dropping the delete.
- [x] 1.2 `push/device/payload.contract.server.test.ts` (create): the exact APNs body for a full and a minimal payload. Seen red by renaming `body.pathname`.

## 2. Verification sweep

- [x] 2.1 Over the touched paths: `npx prettier --write`, `npx eslint`, the push tests, the typecheck, `npm run lint:unused`, `lint:duplication` and `lint:health`. Verify all clean.
