# Tasks

Server tests run in `apps/web` with `npx vitest run --project server <files>` against a throwaway database.

## 1. Bearer session on /image

Test first: `imageAccess.server.test.ts` sends requests through both auth hooks into the image handler, one case
per `media/image-access` access scenario. Red before the hook changes: a member's Bearer is refused a private
photo, and an invalid Bearer beside a member's cookie is served one.

To remove: nothing. The hook's app API branch is reused as it is, and the guard needs no new exemption because
`/image/` is already a public prefix.

- [x] 1.1 In `apps/web/src/lib/infra/hooks/auth.server.ts` (modify), a `/image/` request with `Authorization: Bearer` takes the Bearer session and builds no cookie client. Verify in `apps/web/src/routes/image/[...resourcePath]/imageAccess.server.test.ts` (create): a member's private photo with the Bearer, the same answer on both clients, a signed-out session, an expired token, an invalid token beside a valid cookie, a non-member's token beside a member's cookie, a public photo without an account, a non-member, and a path no image matches. Seen red by dropping the Bearer branch.

## 2. Verification sweep

- [x] 2.1 Over the touched paths: `npx prettier --write`, `npx eslint`, the image, hook and Bearer server tests, the typecheck, `npm run lint:unused`, `lint:duplication` and `lint:health`. Verify all clean.
