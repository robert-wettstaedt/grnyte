# Tasks

Server tests run in `apps/web` with `npx vitest run --project server <files>` against a throwaway database.

## 1. Ingest route

Test first: `ingest.server.test.ts` posts envelopes to the route handler, one case per scenario of the ingest and
flooding requirements of `interface/error-reporting`. Red before the route exists, and each rule seen red again by
breaking it once.

To remove: nothing. `logClientError` and `/api/app/v1/client-errors` stay for open tabs and the app contract. The
crawler filter and the folded-repeat note are reused, not copied.

- [x] 1.1 `apps/web/src/lib/infra/logging/ingest.server.ts` and `apps/web/src/routes/api/1/envelope/+server.ts` (create): read the envelope as a stream with the size cap after decompression, check the DSN key, keep `event` items only, write the exception type, message and frames to `error` and the release, platform, operating system and device to `navigator`, link `created_by` only from a same-origin web session, fold repeats through `noteFailure`. Verify in `ingest.server.test.ts` (create): an event beside a session stores one row; a report naming a user stores no account; a same-origin report from a signed-in session is linked; a gzip report above the cap once decompressed is refused; 50 repeats store one row and the next after the minute stores a second noting 49; a wrong key is refused; a crawler is dropped; the device name is not stored; unfolded repeats store one text, which is what the admin errors list groups by.
- [x] 1.2 The route answers at the path with the trailing slash without a redirect, and records the builds that call it in a comment; `AGENTS.md` notes that it takes no `X-App-Version`. Verify by requests to a running server.

## 2. Hooks

- [x] 2.1 `apps/web/src/hooks.server.test.ts` (modify): the ingest path takes a POST without `Origin` and a same-origin one with the session cookie, and a cross-site POST with the cookie is refused. No hook code changed: every case passed as the hooks are.

## 3. Verification sweep

- [x] 3.1 Over the touched paths: `npx prettier --write`, `npx eslint`, the logging, ingest and hook tests, the typecheck, `npm run lint:unused`, `lint:duplication` and `lint:health`. Verify all clean.

## Discovered

- [later] #1307 SvelteKit refuses a production POST with `Content-Type: text/plain` and no `Origin`. The native SDKs send `application/x-sentry-envelope`, which passes; check on a release build that no report goes through the JS fetch transport.
