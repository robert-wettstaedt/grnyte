# Proposal

## Why

In the PowerSync build a write resolves as soon as the app server has committed it, but the device's local database only receives the change on the next sync, 0.5 to 2 s later in production. Screens were built for Zero, where the server's answer reaches local data by the time the write resolves. So after a save the app shows the state from before it: a new block's page says "Block not found" until the sync catches up (seen on 2026-11-29 with the sync service paused), an edited name shows its old value on the screen the form returns to, and a confirm dialog stayed open until its row synced away (fixed separately in `Dialog.svelte`). Fixing these one screen at a time leaves every future screen to hit the same gap; the write itself should finish when the device holds its result, as it did on Zero.

## What Changes

- A PowerSync write that the server applied resolves only once the device's local database holds the result, using PowerSync's checkpoint requests: after the app server answers, the client requests a checkpoint and waits until it has synced. The wait is capped (5 s) and skipped when the sync connection is down; past the cap, or if the checkpoint cannot be requested or awaited, the write still resolves as applied and the screens catch up as the data arrives, as they do today.
- The admin sync health page also shows this device's own sync state in the PowerSync build (connected, last synced, the error its sync holds), so a broken checkpoint endpoint, which leaves the service reporting healthy, is visible.
- Removed, because the wait makes it redundant: PowerSync's per-row wait `waitForSynced` (the PowerSync `waitForArea`/`waitForBlock`/`waitForRoute` resolve at once).
- The design records how this splits the write path with the offline queue: queued writes keep their result on the device first and never wait, direct writes wait, and it lists the writes that stay direct for good, so later queue changes start from it.
- The sync connection is opened in the checkpoint-requests mode the wait needs. In that mode the whole sync depends on the service's checkpoint endpoint (it is used at every connect and after the offline queue's uploads), so a broken endpoint stops syncing, not only the wait; recovery is a rollback deploy.
- The wait covers the result reaching the screens' collections, not only the device's database.
- The save button's spinner and a confirm dialog's busy state last until the result is on the device, so the screen a form returns to shows the saved data.
- The comments at the two full reloads after a membership change (`regions/new`, `settings` invite accept) name the PowerSync reason; the reloads stay.
- Writes the queue keeps (ascents), refused writes and offline refusals are unchanged.

## Non-goals

- Removing the Zero side of the per-row waits (`waitForRow` behind the Zero `waitForArea`/`waitForBlock`/`waitForRoute`), the undo toast's `waitFor` and `runCommand`'s `beforeRedirect`: the rollback build needs them until R3 (issue 1152).
- Changing the Zero build.
- The `?ascent=` deep link scroll, the move sheet's start position and the topo editor's local lists: they depend on how fast a screen's first local read answers, not on a write, and are left for their own changes.
- Making toggles wait: they already show the tap through `createWanted` and are unaffected by a longer write.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sync/write-path`: a PowerSync write reports success only once the device holds its result, within a bounded wait that never turns an applied write into a failure.
- `sync/engine-switch`: the admin sync health page also shows the device's own sync state in a PowerSync build.

## Impact

- Code: `src/lib/zero/write.powersync.ts` (the wait after the answer), `src/lib/powersync/db.svelte.ts` (connect options and the catch-up helper), their tests, two comments in `src/routes/(app)/regions/new/+page.svelte` and `src/routes/(app)/settings/+page.svelte`, a comment beside each service image pin in `deployment/docker-compose.zero.yml` and `deployment/docker-compose.powersync.local.yml`, one AGENTS.md line, the device section of the admin sync health page (`src/routes/(app)/settings/sync/+page.svelte`, `src/lib/state/engine.ts` and its `.powersync` twin) and its i18n keys in `messages/en.json` and `messages/de.json`. No entity module, route, table, mutator or remote function changes.
- Service: checkpoint requests need PowerSync Service 1.24.0 or later (production reports 1.27.2; the self-hosted 1.27.2 image registers the endpoint) and `@powersync/web` 2.3.0 or later (installed 2.6.0). The API is marked alpha, and turning it on makes all syncing depend on it; task 1 proves connect, reconnect and a queued upload before anything else.
- Cost: a request to the sync service per direct write, per connect and per queued upload, and a save takes as long as the sync round trip (typically 0.5 to 2 s more).
- Deploy: client only. No URL, remote export, `manifest.id` or mutator changes. A tab from before the deploy that reconnects in the old mode makes every save in the new tabs sharing its worker take the full 5 s until it reloads; the build version reload (1149) moves it. Rollback is a rollback deploy, then a revert.
