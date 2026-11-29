# Design

## Context

- `write()` in `src/lib/zero/write.powersync.ts` posts each write to `/api/sync/mutate`, which commits to Postgres before it answers. On an answer below 400 it calls `refreshReads()` (server-read sections) and resolves. Nothing waits for the local SQLite, which PowerSync fills from its own stream.
- Writes the queue keeps (`src/lib/powersync/queueable.ts`, ascents) write their optimistic row locally first and go through `uploadData`; PowerSync's own write checkpoint covers them.
- `src/lib/powersync/db.svelte.ts` opens the database and connects with `CONNECT = { connectionMethod: WEB_SOCKET }`. `getPowerSync()` returns the open database and throws when none is open (after a sign-out or account switch).
- Screens do not read SQLite directly: they read TanStack DB collections, which copy synced rows in through temp tables, so a row can be in SQLite and not yet readable by a screen. `copiedIn()` in `db.svelte.ts` already resolves once no collection has changes left to take in; `waitForSynced` likewise waits at the collection, not at SQLite.
- Per-row waits already exist for a few flows, on both engines: `waitForSynced` (PowerSync) and `waitForRow` (Zero) behind `waitForArea`/`waitForBlock`/`waitForRoute`, used by the undo toasts (`withUndo` `waitFor`, through `runCommand`'s `beforeRedirect`) and by `blocks/[id]/routes/add`. Every other form, dialog and inline save resolves before the device holds its result.
- `@powersync/web` 2.6.0 (`@powersync/common` 2.5.0) has `PowerSyncDatabase.requestCheckpoint(): Promise<CheckpointRequest>` and `CheckpointRequest.waitForSync({ signal })`, both `@alpha`. They need the connect option `checkpointMode: 'requests'` and PowerSync Service 1.24.0 or later. The service captures the source database's replication position when it handles the request, so a request sent after the app server's commit covers that commit.

## Goals / Non-Goals

**Goals:**
- One place makes every direct PowerSync write finish with its result on the device, so no screen has to know about the gap.
- The wait can only delay a success, never turn it into a failure or hang a form.

**Non-Goals:**
- Waiting for anything other than the writer's own result (other members' writes arrive as they do today).
- Touching the Zero twin of `write()`.

## Decisions

### D1. Wait in `write()` after the answer, through a checkpoint request

After a successful answer and before `refreshReads()`, `write()` awaits `catchUp()` from `db.svelte.ts`: `requestCheckpoint()`, then `waitForSync({ signal })`, then `copiedIn()`, so the result is readable by the screens and not only stored in SQLite. `requestCheckpoint()` takes no signal, so the three steps race one `CATCH_UP_LIMIT_MS` timer, and the losing promise gets a `.catch` so it cannot reject unhandled. `refreshReads()` then runs, so the server-read sections and the local data agree when the form moves on.

Alternatives:
- Per-row waits at each call site (extending `waitForSynced`): every create, edit and dialog would need its own, and new screens would miss it. Rejected: a search of `src/routes` and `src/lib` on 2026-11-29 found more than 20 such sites (creates and edits that navigate after the write, inline saves, dialogs).
- Waiting for the next completed sync after the answer (`currentStatus.lastSyncedAt` moving): a checkpoint that completes right after the answer can still predate the commit's replication, so it does not prove the result is local. Rejected.
- Routing all writes through `uploadData` so PowerSync's default write checkpoint covers them: it would rewrite the write path (write ids, refusals, the form's answer) for the same effect. Rejected.

### D2. A bounded wait that never fails a write

`CATCH_UP_LIMIT_MS = 5000`. `catchUp()` resolves at once when no database is open (a sign-out or account switch during the save) or when the sync connection is not up (`currentStatus.connected` false): a sync service outage or a stalled stream must not add the full limit to every save while the app server still answers. Otherwise it resolves on sync, on the limit, or on any error from the three steps, logging the first error per document. `write()` treats every outcome as success: the server has committed, and the existing screens already cope with late data. `requestCheckpoint()` waits without a timeout while reconnecting, so the limit covers all three steps.

`waitForSync()` throws at once while the SDK holds an upload or download error, and an upload error clears only after the next successful upload. So one queued ascent stuck on a failing upload turns the wait off for every direct write until an upload succeeds: those saves behave as today. The log line names this cause, since it is the only trace.

Alternative: no limit. Rejected: a stalled stream would hang every form.

### D3. Enable `checkpointMode: 'requests'` on connect

`CONNECT` gains `checkpointMode: 'requests'`. This makes the whole sync depend on the service's `/sync/checkpoint-request` endpoint, not only the wait: the SDK posts to it at the start of every download iteration (to seed its checkpoint state) and fails that iteration if the post fails, re-sends an unacknowledged request every 10 s, and uses it after each queued upload instead of the legacy write checkpoint. A refused or broken endpoint therefore stops all syncing on every device and makes clients retry, with or without writes. `catchUp()`'s error handling cannot contain that; only a deploy can (D7).

The endpoint is registered in the self-hosted `journeyapps/powersync-service:1.27.2` image the dev stack runs (`CHECKPOINT_ROUTES`, user-authorized), and production reports the same version. The queue's own confirmation (`answerOf`, `settle`, reading the local `write_outcomes` table) does not depend on the format; its after-upload checkpoint moves to the new endpoint, which task 1 exercises.

A shared worker syncs for all tabs with the connect options of the tab that connected last. While a tab from before the deploy is still open and reconnects in legacy mode, the worker's checkpoint state never becomes ready, so a new tab's `requestCheckpoint()` waits until the cap: each of its saves takes the full 5 s, and no error is logged. The build version reload moves such tabs to the new code and ends that window.

### D4. Which writes wait

Only the direct path (`write()` past the queue branch, a successful answer). Queued writes return before any send; refusals and network failures throw before the wait; an offline write is refused before sending. Toggles go through `write()` and wait too: `createWanted` already shows the tap, but it sends one write at a time per toggle, so a burst of taps reaches the server a sync round trip per tap later. What the toggle shows stays correct; no change.

### D5. The membership reloads stay

`regions/new` and the settings invite accept reload the document after the write. With D1 the sync service has replicated the new membership before the reload starts, so the reloaded session syncs the region. Only their comments change (they cite Zero's client).

### D6. The wait and the offline queue split the write path

Two mechanisms close the gap from opposite ends. A queued write (`sync/offline-writes`) puts its result on the device first, as its optimistic row, and the server catches up; PowerSync applies no downloaded checkpoint while uploads are pending, so the optimistic row is never overwritten by older data. A direct write reaches the server first, and this change makes it wait until the device catches up. A mutator that later joins `queueable.ts` leaves the wait path by construction (the queue branch returns before the wait), so extending the queue needs no change here and nothing in this change is removed by it. Each queued entity must give screens an optimistic row to read, as ascents do; one without it would show the same "not found" gap.

Writes that stay direct, because the server decides an outcome the device cannot predict, and so keep the wait for good:
- Membership: region create, invitations, joining, leaving, roles (access and the sync streams depend on them).
- Restructuring: merges, moves, block order, deletes with cascades and undo (many rows at once).
- `regions.settings` writes (the server-side lock and merge in `entities/region/settings.server.ts`).
- Moderation, reports and feedback.
- Account and auth steps, and the upload steps.

Candidates for the queue, entity by entity in their own changes, are the writes a climber makes at the crag: favorites and other toggles, ascent edits, notes and small guidebook edits.

Alternative: queue every entity now instead of waiting. Rejected: each entity needs a client-made dedupe key (a migration and a stream change, as `ascents.uuid`), an optimistic copy of its server logic, a refusal path and a "Not uploaded yet" mark, and the list above can never be queued, so the direct path and its gap would remain anyway.

### D7. Recovery is a deploy, not a runtime fallback

There is no client-side fallback for a broken checkpoint endpoint (D3). Recovery is rolling production back to the previous deployment, then reverting the commit; no data or schema to undo. A flag read at connect was considered and left out (see review.md, decision): changing it needs a redeploy too.

### D8. Diagnostics: the device's own sync state on the admin page

D3 adds a failure the existing diagnostics miss. The admin sync health page (`src/routes/(app)/settings/sync/`) shows the service's replication health through `/health/sync`, which stays healthy while every client fails its checkpoint requests. The device already knows: the SDK reports a failed checkpoint request as a held download error, which the app reads today only as a boolean (`downloadRefused()` in `src/lib/state/engine.powersync.ts`).

So the page gains a section, PowerSync build only, with this device's state from `currentStatus`: connected or not, last completed sync, and the held download or upload error's message. The value comes through the engine seam as one function beside `downloadRefused()` (`src/lib/state/engine.ts` and its `.powersync` twin); the Zero twin returns nothing and the section is not rendered. The SDK's error carries the status, path and response body, never the token; the page shows the message only, to app admins only.

Service-side alerting is out of scope: the per-outcome connection metric the docs describe (`powersync_sync_connections_total`) arrives in service 1.28.0, and the Open Edition has no alerting API yet.

Alternative: a client error report to the server (logging every device's sync error). Rejected for now: it adds an endpoint and storage for a failure an admin can see on their own device first.

### D9. What the wait makes redundant goes in the same change

- `waitForSynced` (`src/lib/powersync/resource.svelte.ts`) subscribes to a collection until a new row appears. After D1 a direct write resolves only once its result is readable in the collections, so every caller (the undo toasts' `waitFor` through `runCommand`'s `beforeRedirect`, and `blocks/[id]/routes/add`) waits for nothing. It is deleted; the PowerSync twins `waitForArea`/`waitForBlock`/`waitForRoute` in `src/lib/entities/{area,block,route}/resources.powersync.svelte.ts` resolve at once, keeping their signatures because `src/lib/powersync/twins.ts` requires both engines to export the same names. The call sites and the Zero twins stay for the rollback build.
- `downloadRefused()` stays (dropped during apply): its shared caller `src/lib/state/global.svelte.ts` needs the Zero twin's answer from the connection state, which the PowerSync-only device state does not give.

Past the 5 s cap (D2) a write resolves before its row is readable, and the PowerSync twins no longer cover that case: the screen behaves as today (a brief not-found until the row arrives), which the cap already accepts for every other write.

## Risks / Trade-offs

- [The checkpoint endpoint fails at runtime (an alpha change in a service upgrade, a proxy rule, an auth change), which stops all syncing (D3)] → task 1 proves connect, reconnect and a queued upload on the local service before anything else is built; a service upgrade reruns those checks before it reaches production, which task 5.2 records beside the image pins and in AGENTS.md so it outlives this change; recovery is D7.
- [Saves feel slower by the sync round trip] → this is the point of the change; the spinner already shows. Measured in the drive (task 7) and on the iPhone.
- [More requests to the sync service: one per direct write, one per connect, one per queued upload, and a re-send every 10 s while a request is unacknowledged] → small next to the sync stream; checked in the drive by watching the service's request log during task 7.1.
- [The 5 s limit hides a slow sync] → past it, behaviour is exactly today's; the drive with the service paused checks both sides of the limit.

## Migration Plan

Client only. Ship in a normal release before or after the 1149 switch; the switch itself does not depend on it. The build version reload moves open tabs to the new code. Rollback: D7.
