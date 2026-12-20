/** The sync connection, as `powersync/db.svelte.ts` reports it. */
export type ConnectionName = 'connected' | 'connecting'

/** How long a reconnect may take before anything reacts; the status bar and the offline flag share it. */
export const RECONNECT_HOLD_MS = 10_000
