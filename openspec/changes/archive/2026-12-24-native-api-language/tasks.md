# Tasks

## 1. The app's language on the wire

- [x] 1.1 Test first in `api.test.ts`: a call sends the language its `language` function answers as
      `accept-language`, read per call. Seen red before 1.2.
- [x] 1.2 `createApi` takes `language: () => string` and adds the header; `sync/native.ts` passes `getLocale`.

## 2. Check it

- [x] 2.1 A sign-up from a German app against a local stack stores `contact_locale = 'de'`. English is the server's
      answer without the header, and the unit test covers a language change between two calls.
- [x] 2.2 Prettier, eslint, vitest, the typecheck.
