Status: stale

# Plan review: powersync-write-waits-for-sync

## Rounds

### Round 1 (snapshot 04be6fae)

Reviewers: reader, grounding, security (triggered: the plan names `settings.server.ts` and the write route). Not clean: one blocker, one major.

Reader's paraphrases, verbatim:

- What this proposes: In the PowerSync build, `write()` stops resolving the moment `/api/sync/mutate` answers <400; it first awaits a new `catchUp()` in `db.svelte.ts`, which requests a PowerSync checkpoint and waits for it to sync, capped at 5 s, skipped when the stream is not connected, and swallowing every error. `CONNECT` gains `checkpointMode: 'requests'`. Queued writes (`ascents.create`), refusals and offline writes do not wait.
- How the existing system works, per this plan: A direct write commits on the app server, which answers; `write()` then calls `refreshReads()` and resolves, while local SQLite only gets the row on the next sync from the stream. Queued writes write an optimistic row first and are covered by PowerSync's own write checkpoint. A few flows already wait per row (`waitForSynced`/`waitForRow`).

Grounding's claim table: every claim about existing code, the SDK API, the shared worker path, the queue's confirmation and the call sites holds, except "a refusal at runtime only falls back to today's behaviour" (contradicted, #P1). The self-hosted 1.27.2 image registers `/sync/checkpoint-request`.

### Round 2 (snapshot 9fb016a8)

Reviewers: reader (fresh), grounding and security (resumed). Not clean: P8 reopened as a blocker, one new major. Security does not dispute P9.

Reader's paraphrases, verbatim:

- What this proposes: In the PowerSync build, a direct write that the server applied no longer resolves right away: write() first awaits a new catchUp() in db.svelte.ts, which requests a checkpoint, waits for it to sync, then waits for copiedIn(), all raced against one 5 s timer; it resolves at once with no database open or the stream not connected, and swallows every error. CONNECT gains checkpointMode: 'requests', which makes all syncing depend on the service's checkpoint endpoint; recovery from a broken endpoint is a rollback deploy, with no runtime flag. Queued ascents, refusals, network failures and offline refusals do not wait.
- How the existing system works, per this plan: write() posts to /api/sync/mutate, which commits to Postgres, and on an answer below 400 runs refreshReads() and resolves; local SQLite gets the row only on the next stream sync. Screens read TanStack collections that copy rows in through per-connection temp tables, so a row can be in SQLite before a screen can read it. Queued ascents write an optimistic row first and upload through uploadData. A few flows already wait per row (waitForSynced/waitForRow). The database connects over WebSocket in legacy mode through a shared worker that uses the options of the tab that connected last.

Round-1 rows confirmed fixed by all reviewers: P1, P2, P3, P5, P6, P7. P8 reopened.

### Round 3 (snapshot 5fcb97fc)

Reviewers: reader (fresh), grounding and security (resumed). Clean: every fixed row confirmed (P1, P2, P3, P5, P6, P7, P8, P10, P12), new findings only apply notes and a nit.

Reader's paraphrases, verbatim:

- What this proposes: In the PowerSync build, a direct write that /api/sync/mutate applied resolves only after a new catchUp() in db.svelte.ts runs requestCheckpoint(), then waitForSync(), then copiedIn(), all raced against one 5 s timer; it resolves at once with no database open or the stream disconnected, and logs and swallows every error. CONNECT gains checkpointMode: 'requests', which makes all syncing depend on the service's checkpoint endpoint, so recovery from a broken endpoint is a rollback deploy; task 5.2 records the upgrade check beside the four service image pins and in AGENTS.md. Queued ascents, refusals, network failures and offline refusals do not wait.
- How the existing system works, per this plan: write() posts to /api/sync/mutate, which commits to Postgres, and on an answer below 400 runs refreshReads() and resolves; local SQLite gets the row only on the next stream sync. Screens read TanStack DB collections that copy rows in through per-connection temp tables, which copiedIn() waits on. Queued ascents write an optimistic row first and upload through uploadData under PowerSync's write checkpoint. A few flows wait per row (waitForSynced/waitForRow). The database connects over WebSocket through a shared worker that syncs with the options of the tab that connected last.

### Round 4 (snapshot 0764665a, after the diagnostics were added)

Reviewers: reader (fresh), grounding and security (resumed). Not clean: one major. Every earlier fixed row confirmed.

Reader's paraphrases, verbatim:

- What this proposes: In the PowerSync build, a direct write that /api/sync/mutate applied resolves only after catchUp() in db.svelte.ts has run requestCheckpoint(), waitForSync() and copiedIn(), raced against one 5 s cap; it resolves at once when no database is open or the stream is down and swallows every error. CONNECT gains checkpointMode: 'requests', so all syncing depends on the service's checkpoint endpoint; recovery from a broken endpoint is a rollback deploy, and task 5.2 records the upgrade check beside the image pins and in AGENTS.md. New this round (D8): the admin sync health page gets a PowerSync-only section with this device's own sync state (connected, last completed sync, the held download or upload error's message), read from currentStatus through one new engine-seam function beside downloadRefused(), so a broken checkpoint endpoint is visible even while /health/sync reports healthy.
- How the existing system works, per this plan: write() posts to /api/sync/mutate, which commits before it answers, then runs refreshReads() and resolves; SQLite gets the row on the next stream sync, and screens read TanStack DB collections that copy rows in through temp tables (copiedIn() waits on that). Queued ascents write an optimistic row first and upload through uploadData. A shared worker syncs for all tabs with the options of the tab that connected last. The admin sync health page shows only the service's replication health from /health/sync; the app reads the device's sync error only as the boolean downloadRefused() in engine.powersync.ts, whose Zero twin is engine.ts.

### Round 5 (snapshot 2f78c245)

Reviewers: reader (fresh), grounding and security (resumed). Clean: no new findings; P16 and P19 confirmed fixed, P17 and P18 apply notes in place, every earlier fixed row confirmed. Grounding and reader confirmed in @powersync/web 2.6.0 that with a mobile user agent the checkpoint request is a POST through the page's global fetch (TabLocalStreamingSyncImplementation, WebRemote.ts:12-14), so the forced failure in 1.1 and 7.1 reaches it.

Reader's paraphrases, verbatim:

- What this proposes: In the PowerSync build, a direct write that /api/sync/mutate applied resolves only after catchUp() in db.svelte.ts has run requestCheckpoint(), waitForSync() and copiedIn(), raced against one 5 s cap; it resolves at once when no database is open or the stream is down, and never fails an applied write. CONNECT gains checkpointMode: 'requests', so all syncing depends on the service's checkpoint endpoint; recovery from a broken endpoint is a rollback deploy, and task 5.2 records the upgrade check at the image pins and in AGENTS.md. The admin sync health page gains a PowerSync-only section showing this device's last completed sync and held sync error message, read through one engine-seam function beside downloadRefused(); tasks 1.1 and 7.1 force that failure by emulating a mobile user agent and patching the page's fetch before load.
- How the existing system works, per this plan: write() posts to /api/sync/mutate, which commits before it answers, then on an answer below 400 runs refreshReads() and resolves; SQLite gets the row on the next stream sync and TanStack DB collections then copy it in, which copiedIn() waits on. Queued ascents write an optimistic row first and upload through uploadData. On desktop a shared worker syncs for all tabs with the options of the tab that connected last; on Android/iOS user agents and Safari, sync runs in the page. The admin page shows only the service's replication health, and the app reads the device's sync error only as the boolean downloadRefused().

## Findings

| # | raised by | file:line | severity | claim | status | reason/evidence |
|---|---|---|---|---|---|---|
| P1 | security (S1), grounding (G1), reader (2) | design.md:40, :67; proposal.md:9, :36-38; tasks.md:5 | blocker | In `requests` mode the SDK seeds a checkpoint request at every download iteration and fails the iteration if it fails, and uses the endpoint after queued uploads, so a broken endpoint stops all syncing; the plan claimed a refusal only falls back to today's behaviour | fixed | Confirmed at `@powersync/web/node_modules/@powersync/shared-internals/src/client/sync/stream/AbstractStreamingSyncImplementation.ts:908-921`. D3 and the risks, proposal and tasks 1.1 rewritten; recovery is D7 |
| P2 | reader (1) | design.md:25; tasks.md:9 | major | The wait ends at SQLite, but screens read TanStack DB collections that copy rows in later, so a renamed area or a deleted ascent can still show the old state | fixed | `copiedIn()` at `db.svelte.ts:296`; D1 now awaits it inside the cap, task 2.1 tests it, Context names the layer |
| P3 | security (S2) | design.md:34; tasks.md:9 | apply-note | `getPowerSync()` throws when no database is open (sign-out mid-save), so an applied write would be reported failed | fixed | D2 resolves at once with no database; a case in task 2.1 |
| P4 | reader (3), grounding (G3) | tasks.md:9 | apply-note | `requestCheckpoint()` takes no signal (race it, catch the loser); `waitForSync()` throws while an upload error is held, turning the wait off until an upload succeeds | apply-note | Apply notes under 2.1; D2 names the upload-error case |
| P5 | reader (4) | tasks.md:25-26; design.md:69; proposal.md:20 | apply-note | References to plans and probes not in the repo (1149 task 2.4, a runbook, the 2026-11-29 sweep) | fixed | Inline descriptions in 6.1 and 6.2; the runbook reference removed |
| P6 | reader (5) | design.md:44 | apply-note | `createWanted` sends one write at a time per toggle, so rapid taps reach the server a round trip apart | fixed | D4 states it |
| P7 | grounding (G2) | tasks.md:9 | apply-note | No test asserts `CONNECT` carries `checkpointMode: 'requests'`; dropped, every wait ends at once with tests green | fixed | Task 2.1 extends the connect-options test |
| P8 | grounding (G4, R2-1) | design.md:49; proposal.md:39 | blocker (reopened) | A shared worker uses the connect options of the last tab to connect; round 1 wrote that saves then behave as today, but an old tab in legacy mode leaves the worker checkpoint state pending, so every save in new tabs takes the full 5 s with no log | fixed | Round 2: design D3 and the proposal deploy line now say the full 5 s until the old tab reloads (ConnectionManager.ts:241-246, AbstractStreamingSyncImplementation.ts:133, :914) |
| P9 | security (S1) | design.md (D7) | decision | A kill switch (a flag read at connect) so a service-side regression can be turned off without a client release | decision | Ruled unneeded by the implementer: a Vercel env change needs a redeploy, as does rolling back to the previous deployment. That rests on Vercel's behaviour, outside the snapshot, so it is the user's call. User ruled 2026-11-29: no kill switch |
| P10 | security (R2-S1) | design.md:74 | major | The upgrade check that protects against a sync-wide outage lives only in this archived design; nothing beside the image pins or in AGENTS.md records it | fixed | Task 5.2 adds a comment at each of the four image pins and an AGENTS.md line with the checks; risk line points to it |
| P11 | grounding (R2-2), reader (R2-1) | design.md:26; tasks.md:9 | apply-note | copiedIn() has no deadline, so when the cap wins the race its write-lock poll keeps running | apply-note | Apply note under 2.1 |
| P12 | reader (R2-2) | design.md:79 | nit | D7 sat under Risks instead of Decisions | fixed | Moved under Decisions |
| P13 | reader (R3-1) | tasks.md:26 | apply-note | The AGENTS.md line placed inside the open-tab deploy list would read as an open-tab hazard | apply-note | Apply note under 5.2 |
| P14 | reader (R3-2) | tasks.md:26 | apply-note | The upgrade check should also cover a @powersync/web upgrade | apply-note | Apply note under 5.2 |
| P15 | reader (R3-3) | proposal.md:36 | nit | The Impact code line omitted the compose files and AGENTS.md that task 5.2 edits | fixed | Listed in the proposal Impact line |
| P16 | reader (R4-1, major), security (R4-S2), grounding (R4-2) | tasks.md:5, :38 | major | On desktop PowerSync syncs in a shared worker, so intercepting /sync/checkpoint-request in the page never reaches it; the forced failure in 1.1 and its check in 7.1 cannot happen as written | fixed | Confirmed at @powersync/web resolveAndValidateOptions.ts:27-31 (multi-tab off only for Android/iOS agents and Safari). 1.1 and 7.1 now emulate a mobile user agent, patch the page's fetch before load and confirm the held error first |
| P17 | security (R4-S1), grounding (R4-1), reader (R4-2) | tasks.md:34; design.md D8 | apply-note | The page has no route gate and the health renders inside QueryState, so a section rendered by the build alone shows to members and is inserted above loaded content | apply-note | Apply note under 6.3: render inside the answered branch, update the page hint |
| P18 | reader (R4-3), grounding (R4-3) | tasks.md:32; .openspec.yaml | apply-note | connection() already gives "connected"; the test file is engine.powersync.svelte.test.ts; the token test needs a fake error hiding the token outside its message | apply-note | Apply note under 6.1; x-paths corrected |
| P19 | reader (R4-4) | design.md:89; tasks.md:47 | nit | "task 6" should be task 7; the x-issue follow-up line is outdated | fixed | Both lines updated |
