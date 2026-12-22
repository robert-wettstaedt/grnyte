import { describe, expect, it } from 'vitest'
import { soak, type Sample } from './soak'

const S = 1000
/** One sample every 10 s; `change` edits the default (active, connected, synced at its own time). */
const log = (seconds: number, change: (sample: Sample) => Partial<Sample> = () => ({})): Sample[] =>
  Array.from({ length: seconds / 10 + 1 }, (_, i) => {
    const sample = { active: true, connected: true, syncedAt: i * 10 * S, t: i * 10 * S }
    return { ...sample, ...change(sample) }
  })

describe('soak', () => {
  it('passes a clean hour', () => {
    expect(soak({ samples: log(3600), starts: 1 })).toEqual({
      longestReturnMs: 0,
      pass: true,
      reconnects: 0,
      restarts: 0,
      returns: 0,
    })
  })

  it('misses on a restart', () => {
    expect(soak({ samples: log(3600), starts: 2 })).toMatchObject({ pass: false, restarts: 1 })
  })

  it('passes a return that shows a newer sync 20 s later, and counts the reconnect', () => {
    // Away from 100 s to 700 s; the sync from before stays until 720 s.
    const samples = log(3600, ({ t }) => ({
      active: t < 100 * S || t >= 700 * S,
      connected: t < 100 * S || t >= 720 * S,
      syncedAt: t < 720 * S ? Math.min(t, 90 * S) : t,
    }))

    expect(soak({ samples, starts: 1 })).toEqual({
      longestReturnMs: 20 * S,
      pass: true,
      reconnects: 1,
      restarts: 0,
      returns: 1,
    })
  })

  it('misses a return with no newer sync within 30 s', () => {
    const samples = log(3600, ({ t }) => ({
      active: t < 100 * S || t >= 700 * S,
      syncedAt: t < 740 * S ? Math.min(t, 90 * S) : t,
    }))

    expect(soak({ samples, starts: 1 })).toMatchObject({ longestReturnMs: 40 * S, pass: false, returns: 1 })
  })

  it('counts a return that never shows a newer sync up to the end of the log', () => {
    const samples = log(800, ({ t }) => ({ active: t < 100 * S || t >= 700 * S, syncedAt: Math.min(t, 90 * S) }))

    expect(soak({ samples, starts: 1 })).toMatchObject({ longestReturnMs: 100 * S, pass: false })
  })
})
