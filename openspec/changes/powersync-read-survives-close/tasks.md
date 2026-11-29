# Tasks

- [x] 1. Test in the existing `resource.svelte.test.ts` harness: `env.open` drives `powerSyncOpen`, the faked `collections` throws "PowerSync is not initialized" while closed; a mounted `psResource` whose dep changes while closed keeps its rows and phase. Red before the fix
- [x] 2. `db.svelte.ts`: `db` becomes `$state.raw`; `powerSyncOpen()` is `db != null` (no second flag to keep in step)
- [x] 3. `psResource` adds `powerSyncOpen()` to the condition it already passes `useLiveQuery`; `resourceOf` holds data and phase while closed
- [x] 3a. Test: `sqlResource` mounted while no database is open watches nothing and is loading; red before (throws). Its effect returns early while closed
- [x] 4. Test green; prettier, eslint, vitest browser project, svelte-check, fallow lints
- [x] 5. Drive the cross-tab sign-out (PowerSync build, Firefox) at 375x667 and 1280x800: no error state, no "PowerSync is not initialized", no `logClientError`
