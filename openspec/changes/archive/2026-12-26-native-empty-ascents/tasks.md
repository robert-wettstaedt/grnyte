# Tasks

Paths are under `apps/native/src/` unless they start with `packages/`. A task that names a test writes it first and sees it
fail.

## 1. Subtract

- [x] 1.1 Move `sync/essentials.ts` to `sync/read/` and modify its imports. Verify: the typecheck.
- [x] 1.2 Create `sync/read/offline.ts` with its test (not connected and a failed attempt; not before the first attempt has
      ended), and modify `profile/numbers.ts` and `markdown/names/references.ts` to use it. Verify: their tests stay green.

## 2. Rules, no device

- [x] 2.1 Create `sync/read/useRead.ts` and `sync/read/readOf.ts` (design section 3). Test first for `readOf`: loading, an
      older answer after the query changed, an older error, a failure, an answer.
- [x] 2.2 Create `sync/read/missing.ts`, and modify `ascents/list/filter.ts`: the states `failed` and `notDownloaded` of design section 2. Test
      first in `filter.test.ts`.
- [x] 2.3 Modify `en.json` and `de.json` in `packages/shared/messages/`: the keys of design section 8. Verify: the message
      test of `packages/shared`.
- [x] 2.4 Create `ascents/screen/notice.ts` with its test: each notice in the table of design section 2, all four types.

## 3. The pages

- [x] 3.1 Modify `ui/notice/ContentNotice.tsx`, `props.ts` and `ui/README.md`: `announce`. Verify: on an Android phone TalkBack reads
      each notice once, about a second after it appears. iOS makes the same call, which was not listened to. That a page
      coming back to the front does not repeat it is checked by reading the code.
- [x] 3.2 Modify `ascents/list/AscentList.tsx`: it draws `notice`, with the room of design section 5. Its stories show every
      reason. Verify: `stories.test.ts`, and the stories on a device.
- [x] 3.3 Modify `ascents/screen/useRouteAscents.ts` and `AscentsScreen.tsx`: `useRead`, offline and failed reads, the notice,
      and what goes with a missing route. Verify: the typecheck and 4.2.
- [x] 3.4 Modify `ascents/screen/AscentLink.tsx`: the list and the same rules. Verify: the typecheck, and in 4.2 a link to an
      ascent that does not exist.
- [x] 3.5 Modify `apps/native/AGENTS.md`: `sync/read` and when a page uses `useRead`. Verify: read against design section 3.

## 4. Checks

- [x] 4.1 First pictures of the page with a type that nobody has, on iPhone and Android, for the user.
- [x] 4.2 `/grnyte-verify-native` on phone and tablet: every reason, both themes, English and German, upright and sideways,
      largest text, VoiceOver's tree and TalkBack. The notice stands in the middle below the header, a short page does not
      scroll, and a tall one scrolls under the bar without moving inside itself.
- [x] 4.3 A first sync from an empty store on the page: placeholders, then rows, never "not found" or "none yet" between them.
- [x] 4.4 "Retry" with a query broken on purpose. Verify: the edit is reverted.
- [x] 4.5 Recordings of design section 7 on iPhone and Android, with reduced motion too.
- [x] 4.6 Compare with the PWA page once more and bring design section 9 up to date.
- [x] 4.7 The sweep: prettier, eslint, vitest in `apps/native` and `packages/shared`, typecheck, `lint:duplication`,
      `lint:unused`, `lint:health`.
