# Proposal

## Why

The native app can only save through its queue of offline writes, which knows 14 mutators
(`packages/shared/src/queue/queueable.ts`). It has no way to send a write that needs a connection in the PWA too:
adding and deleting a parking spot (the PWA has no write that edits one), adding a topo photo or replacing it,
a write with photos attached, and a region's name and members. Their screens wait for that way.

The PWA queues creating, deleting, moving, merging and restoring areas, blocks and routes, and a topo's lines, order and
deletion
(`apps/web/src/lib/sync/powersync/queue/contract/queueable.ts`). The owner decided full parity: those work offline
in the native app too, through its queue, in a change of their own. They do not use what this change adds.

## What Changes

- The native app gets one way to send a named mutator with its args straight to `/api/sync/mutate` and to learn how
  it ended: saved with the server's data, refused with message, field and conflicts, or no connection.
- It reuses the queue's sender: the signed-in account's token, one renewal of a refused token, the 15 s limit and the
  app's version. The sender now also sends the app's language, on queued writes too.
- Without a connection the answer comes at once and nothing is kept on the device.
- A write that got no answer keeps its write id for a retry made within a minute, so a write that did commit applies
  once.
- A saved write answers only once the device holds the server's copy, or after a limit of 5 s.
- A form hook shows "saving" while it waits, keeps the leave guard, and hands a refusal to the form's fields, with
  the parts the edit forms use. It has no caller yet.

Nothing on the server changes: the route already runs any mutator of the registry.

## Non-goals

- Any screen, form or button, the debug page included. The check on a device uses a probe that is not committed. The first caller comes with the first form that needs it.
- Making more writes work offline, and any write the PWA queues: those come into the native queue elsewhere.
- Undo of a deletion (#1500).
- Typing a write's args by its name: the mutator definitions live in `apps/web`, not in `@grnyte/shared`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sync/native-client`: adds how the native app sends a write that is not queued.

## Impact

- `apps/native/src/sync/`: `send.ts` moves to `sync/write/send.ts` and gains the language header; new
  `sync/write/direct.ts` and `sync/write/caughtUp.ts`; `start.ts` and `native.ts` wire them; `collections.ts` and
  `start/SignedIn.tsx` hand the write to the screens.
- `apps/native/src/forms/server/`: the form hook and its pure part.
- `apps/native/AGENTS.md` and `apps/native/.claude/rules/forms.md`: where to look, and how a first caller is recorded.
- Routes and tables: none change. `/api/sync/mutate` is called as before. No URL, remote export or `manifest.id`
  changes, so nothing breaks for loaded tabs or installed builds. The new `accept-language` header is ignored by
  the route today.
