# Design

## Context

See `proposal.md`, "Why". Confirmed in the code, not only read in the issue:

- `apps/web/src/lib/sync/write/syncMutate.server.ts` looks the mutator up in the whole registry (`getMutator`), so
  `/api/sync/mutate` takes a write that no queue knows. It answers `{ data }`, or `{ conflicts, field, message }`
  with a status, and applies one write id once (`applied_writes`).
- `apps/native/src/sync/send.ts` is the queue's sender: one POST as the account, one renewal of a refused token, a
  15 s limit, `x-app-version`. It sends no language yet.
- The PWA's counterpart is `write()` in `apps/web/src/lib/sync/write/write.ts`: offline check, a write id kept for a
  retry of an unanswered write, `catchUp()` before it answers.
- All writes are custom mutators posted to that one route. No read, stream, schema or remote function changes.

## Goals / Non-Goals

**Goals:** one small interface that every later form uses the same way, with tests in Node for each answer.

**Non-Goals:** typed args per mutator name, resending inside one write, and anything in `proposal.md`, "Non-goals".

## Decisions

### 1. Reuse the sender, skip the queue (option 1 of the issue)

`createSend` already does the account check, the renewal and the limit. The direct write calls the same sender
instance the uploader uses.

Option 2, queue the write and wait for its answer, was rejected: a queued write must deduplicate on a key in its args
and needs a `QueueEntry` (optimistic rows, `describe`, refusal handling) per mutator, it stays on the device when no
answer comes, and it would be sent later. The issue asks for the opposite: not kept, not sent later.

Checked in `@grnyte/shared` first: `queue/queue.ts` has the `Sender` and `Conflict` types, which are reused. It has
no direct write, and the PWA's `write.ts` is tied to Svelte state and the web's session store, so it cannot be
imported. Its rules are copied in small: the kept id and the catch-up.

### 2. The interface

`sync/write/direct.ts`, plain TypeScript with injected parts:

```ts
type Written<T> =
  | { data: T; status: 'saved' }
  | { conflicts?: Conflict[]; field?: string; message?: string; status: 'refused' }
  | { status: 'offline' }
type Write = <T = unknown>(name: string, args: unknown) => Promise<Written<T>>

createDirect({ caughtUp, offline, outdated, send, uuid, now }): Write
```

- `offline()` is `isOffline(db.currentStatus)` from `sync/read/offline.ts`. True: answers `offline`, sends nothing.
- Unanswered, which is no answer, a status of 500 and above, or a 401 (the sender answers the first 401 when the
  resend after a renewal got none): `offline` if the device is offline by then, else `refused` without a message.
  The write id is remembered.
- `app_update_required`: tells `outdated`, as the uploader does, and ends refused without a message.
- Any other refusal: `refused` with the server's `message`, `field` and `conflicts`, passed through as sent.
- Saved: awaits `caughtUp()`, then answers the server's `data`.

`message` stays what the server sent. The form layer words it (decision 6), so `sync/write/` needs no copy.

### 3. The kept write id

As the PWA: the last unanswered write keeps `{ id, key: name + JSON(args), at }` for 60 s. The same write made
again reuses the id. It is remembered only if no other write began meanwhile. A write sent here may have no
deduplication key in its args (`areas.addParking` has none), and then a lost answer has no other protection. One
that has a key, such as a `uuid`, makes it once per form and keeps it across presses: a new one on each press would
change the args, so the kept id would never be reused. Under a true 401 nothing was applied, so keeping the id there
costs nothing.

The PWA also resends up to two more times inside one write. Left out: the person's second press does the same with
the kept id, and the form shows the refusal meanwhile. One case is resent, once and under the same id: a send
that got no answer while the app closed its own connections (`reconnect` after a return to the app or a network
change, which on Android cuts every open request).

### 4. Catch-up

`sync/write/caughtUp.ts`: `db.requestCheckpoint()` then `waitForSync`, raced against 5 s, skipped when the sync is
not connected. Both calls can reject (a database closed by a sign-out, a sync error). A sync error from an earlier attempt
stays in the status until a sync completes and fails the wait at once, so while the sync is connected it waits
again for the same checkpoint, as the PWA's `untilCaughtUp`, until the limit. The native sync already connects with `checkpointMode: 'requests'`. The PWA additionally waits for
its TanStack collections to copy rows in (`copiedIn`). Native pages that read a just-added row read through
`useQuery` or `useRead` on the database itself, so this is left out; if a later form reads through a collection
right after its save and misses the row, that wait goes here.

### 5. Wiring

- `createSend` moves to `sync/write/send.ts` (keeps `sync/` at its module count) and takes `language: () => string`,
  sent as `accept-language`, as `auth/api.ts` does.
- `createStart` builds one sender per open account, hands it to the uploader and to `createDirect`, and exposes
  `write()`, the open account's own direct write, which `SignedIn` takes once as it takes the collections. A form
  that calls it after its account closed sends nothing: its sender reads another account's session, or none.
- `SignedInContext` gains `write` and `isOpen()`, so a screen calls `useSignedIn().write` and a story can pass a
  stand-in. `isOpen()` says whether this account's database is still the open one (`app.database() === db`): a
  sign-out or an ended session closes it, which an unmount alone cannot tell from a discarded form.

### 6. The form hook

`forms/server/`, a new folder because `forms/actions/` is at its seven modules (`forms/` itself is over the limit
already, which this change does not make better or fix):

- `saved.ts`: `refusalOf(written)` turns a `Written` that is not saved into the `Refusal` the fields take. A message
  that is a catalogue key, alone or wrapped by `formError` (`isMessage(codeOf(message))`), is worded with `reason()`
  and keeps its `field`. A missing message or any other text, such as a bare "Error: 429" of the framework, becomes
  `error_server_title`. No connection becomes `error_offline_title`. Tested in Node.
- `useServerSave({ changed, save, onSaved, onConflicts })`: `useSubmit` for `busy` and `refusal`,
  `useLeaveGuard(changed)` for `cancel` and `finish`. `save` answers a `Written`, or a `Refusal` of the form's own
  check, or nothing. `onSaved(data, finish)` decides where the form goes, since only the caller knows the new row's
  page. Conflicts go to `onConflicts` with `saveFailed()`, as in `useQueuedSave`; any other refusal vibrates through
  `useFormCheck` already.
- Left while the write is out: `onSaved` and `onConflicts` are not called. A refusal shows through `showRefusal`
  (`forms/showRefusal.ts`), a save through the `common_saved` toast. That toast comes with the form open too, as in `useQueuedSave`: a
  discard asked meanwhile drops the form's close, and the toast is then the only word of the save. A queued write needs neither because
  `RefusalNotices` reports it; a direct write is in no table. When `isOpen()` is false by then, nothing is told:
  the signed-out layout has a dialog host too, and the next account would see it.

The hook is tested in Node with jsdom and a `createRoot` of its own, as `forms/useFormCheck.test.ts` does, because
the cases after leaving need an unmount. It has no caller in this change. Its test imports it, so `lint:unused` does not report the file and it carries
no ignore comment.

### 7. Recording the first native caller

Root `AGENTS.md` asks for the first build that calls a server name. The comment on `Write` and a line in
`apps/native/AGENTS.md` say it: the pull request that adds the first native caller of a mutator notes the build on
that mutator in `apps/web/src/lib/entities/**/write/mutators.ts`. This change commits no caller.

## Look

Nothing visible changes: no screen, component or copy. The hook only drives parts that exist (`busy` on the form's
action, a refusal at its field, the dialog and the toast).

## Device check

The issue asks for one write sent from a development build. It is done with a probe that is not committed: a
temporary button on the debug page that calls `write('areas.deleteParking', { id })` through `useServerSave`, on a
throwaway local stack.

## Risks / Trade-offs

- [A 15 s wait on a dead connection that the system still calls reachable] → the same limit as the queue and the
  PWA; the form shows "saving" and the leave guard still lets the person out.
- [`accept-language` now goes with queued writes too] → the route ignores it today; it is the header every other
  call sends.
- [The kept id answers a stale stored result if the row changed elsewhere within the minute] → as the PWA; bounded
  by 60 s and by "no other write in between".
- [`send.ts` moves while other threads work in `sync/`] → only `start.ts` imports it.
