# Share which rows still have a queued write

## Why

After a refused save, a row on the device keeps `pending = 1` until the server's copy replaces it. An edit form that opens in
that moment would show the refused value, so both apps first ask whether a write of the row is still queued. Each has its own
copy of that question (#1682). A new way for a write to name its row can be missed in one of them, and that form then waits
forever or shows the refused value.

## What Changes

- `packages/shared/src/queue/queue.ts` gets `queuedSubjects`: the rows the queued writes name. It reads the queue with the
  helper the upload already uses.
- `packages/shared/src/queue/keys.ts` gets `namesRow`: whether a row is among them, by its number or its uuid.
- The web keeps its live list and its check for a changed list, and behaves as before. The native app keeps its single read.
- The native app now counts a move, merge or reorder too. It queues none of these today, so nothing changes there yet. A
  queued one marks its rows `pending`, and the form of such a row would wait for a copy that cannot come before the write is
  sent.

No URL, remote function or table changes, so nothing is client-breaking.

## Non-goals

- The wait itself, and what a form shows meanwhile.
- Queueing a move in the native app.
