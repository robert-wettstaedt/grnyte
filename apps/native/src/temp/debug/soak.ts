/** How soon after a return the status must show a newer sync. */
const RETURN_LIMIT_MS = 30_000

export interface Sample {
  /** Whether the app was in the foreground. */
  active: boolean
  connected: boolean
  /** The status's last sync, in ms; absent before the first. */
  syncedAt?: number
  t: number
}

export interface SoakResult {
  /** The longest wait after a return for a sync newer than the one held at the return. */
  longestReturnMs: number
  pass: boolean
  reconnects: number
  /** Process starts beyond the first. */
  restarts: number
  returns: number
}

/** `starts` is the counter kept in storage; `samples` are in time order. */
export function soak({ samples, starts }: { samples: Sample[]; starts: number }): SoakResult {
  const waits: number[] = []
  let reconnects = 0
  samples.forEach((sample, i) => {
    const before = samples[i - 1]
    if (before == null) return
    if (sample.connected && !before.connected) reconnects++
    if (!sample.active || before.active) return
    const held = before.syncedAt ?? -Infinity
    const newer = samples.slice(i).find((later) => (later.syncedAt ?? -Infinity) > held)
    waits.push((newer ?? samples.at(-1)!).t - sample.t)
  })
  const longestReturnMs = Math.max(0, ...waits)
  const restarts = starts - 1
  return {
    longestReturnMs,
    pass: restarts === 0 && longestReturnMs <= RETURN_LIMIT_MS,
    reconnects,
    restarts,
    returns: waits.length,
  }
}
