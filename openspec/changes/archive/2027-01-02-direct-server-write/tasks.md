# Tasks

## 1. The sender

- [x] 1.1 Move `sync/send.ts` and `sync/send.test.ts` to `sync/write/`, and fix the import in `sync/start.ts`; `send.test.ts` passes
- [x] 1.2 Add `language` to `createSend`, sent as `accept-language`, with the new `language` field of `StartDeps` passed on in `sync/start.ts` and `getLocale` in `sync/native.ts`; the header test in `send.test.ts` is seen red first, and `start.test.ts` still passes

## 2. The direct write

- [x] 2.1 Create `sync/write/direct.ts` with `Written`, `Write` and `createDirect`, and `sync/write/direct.test.ts`, which sees each answer against a server stand-in through the real `createSend`: saved with data, refused with message, field and conflicts, offline at once without a request, no answer while online, a 500, `app_update_required`, a renewed token, a second 401. Each is seen red once
- [x] 2.2 The kept write id in `direct.ts`: the same write after no answer, after a 500 and after a 401 followed by no answer reuses its id; a different write, one made after another began, or one after 60 s does not; tests seen red
- [x] 2.3 Create `sync/write/caughtUp.ts` and `sync/write/caughtUp.test.ts`: waits for a requested checkpoint, ends after 5 s, skips when not connected, and waits again for the same checkpoint after a failed request or wait while connected; seen red

## 3. Wiring

- [x] 3.1 `createStart` shares one sender between the uploader and `createDirect` and exposes `write`; `start.test.ts` sends a write that is not in the queue through `app.write` and sees it arrive with the account's token, no write with no account open, and nothing sent by the write of an account that closed
- [x] 3.2 `SignedInContext` (`sync/collections.ts`) and `start/SignedIn.tsx` hand `write` and `isOpen` to the screens; `npm run check -w @grnyte/native` passes

## 4. The form hook

- [x] 4.1 Create `forms/server/saved.ts` with `refusalOf` and `forms/server/saved.test.ts`: a field refusal with a catalogue key, a `formError` wrapped key, a refusal without a message, the text "Error: 429", and no connection; seen red
- [x] 4.2 Create `forms/server/useServerSave.ts` on `useSubmit` and `useLeaveGuard` and `forms/server/useServerSave.test.ts` in jsdom with its own `createRoot`: open and saved (`onSaved` gets the data), open and refused (the refusal is returned), conflicts (`onConflicts`), left and refused (the dialog, no callback), left and saved (the toast, no `onSaved`), and the account closed (nothing told); each seen red
  - Apply note: check `isOpen()` before the split into open and left, so a mounted form of a closed account shows nothing either; the test covers both.
  - Apply note: a refusal or a rejection of the form's own step is told by the dialog too once the form was left; `forms/useStillOpen.ts` is the mounted check, shared with `useQueuedSave`.
  - Apply note: a save is told by the toast with the form open too, and a send cut off by the app's own reconnect goes once more under the same id (`dropped` in `createDirect`).
  - Apply note: `lint:unused` does not report the file, so it carries no ignore comment.

## 5. Docs

- [x] 5.1 `apps/native/AGENTS.md` and `apps/native/.claude/rules/forms.md` name the direct write, that it is for a write where the PWA sends it online only, photos attached included, that a key such as a `uuid` in its args is made once per form, and how a first caller is recorded; the comment on `Write` says the same. Read back for agreement with the code

## 6. Verification

- [x] 6.1 With the uncommitted probe on a development build against a throwaway local stack, on an iPad simulator: `areas.deleteParking` arrives and the parking spot is gone on the server (psql), a refused write shows its reason, cut off from the stack the answer is "no connection" at once, a write refused after the form was left shows the dialog and one saved after it the toast
- [x] 6.2 Prettier, eslint, the native vitest, the type check, `lint:unused`, `lint:duplication` and `lint:health` pass over the touched paths

## Discovered

- [later] #1999: the same check on the Android phone, with the first real form, and the resend after the app closed its own connections, which only Android cuts. Noted on that issue with the review's three known limits.
