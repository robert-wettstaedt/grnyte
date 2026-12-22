# Tasks

Client tests run in `apps/web` with `npx vitest run --project browser <files>`, server tests with
`--project server` against a throwaway database.

## 1. Envelope sender

Test first: `envelope.test.ts` for the envelope shape and `report.test.ts` for the send, the dedupe and the storm
cap. Each rule seen red by breaking it once.

To remove: the lazy import of `errors.remote` in `report.ts` and the comment about its ordering. `errors.remote.ts`
and `/api/app/v1/client-errors` stay.

- [x] 1.1 `apps/web/src/lib/infra/logging/capture/envelope.ts` (create): one envelope with one event from a thrown value: type, message with a driver code, frames from a V8 or a JavaScriptCore and Gecko stack oldest first, the cause chain first cause first and bounded, release, page address and user agent, and the scope as a tag. A thrown non-error is sent as a message describing its shape. Verify in `envelope.test.ts` (create).
- [x] 1.2 `apps/web/src/lib/infra/logging/capture/report.ts` (modify): post the envelope to the ingest with `keepalive`, with the page address cut to origin and pathname. Verify in `report.test.ts` (modify): one POST to the ingest path with the key; the same error three times sends once; 30 different errors send 20; a throwing send does not throw.
- [x] 1.3 `apps/web/src/lib/infra/logging/ingest.server.ts` (modify): open the stored text with the `scope` tag and store the request's user agent. Verify in `ingest.server.test.ts` (modify): the sender's own envelope from a same-origin session stores the scope, type, message, frames newest first, cause and account; a user agent claimed inside the report is not the one stored.

## 2. Verification

- [x] 2.1 Over the touched paths: `npx prettier --write`, `npx eslint`, the logging and ingest tests, the typecheck, `npm run lint:unused`, `lint:duplication` and `lint:health`. Verify all clean.
- [x] 2.2 Drive a running server: a thrown error and a rejected promise each arrive as one row, linked to the account when signed in and to none when not, and show on the admin errors page at 375x667 and 1280x800 in light and dark.
