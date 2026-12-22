import { describe, expect, it } from 'vitest'
import { measure, median } from './measure'

describe('measure', () => {
  it('passes a cold start under 2 s and a first sync under 15 s', () => {
    const results = measure({
      collectionRows: 1400,
      connect: 500,
      mapRows: 1999,
      priorities: { 0: 900 },
      synced: 15_499,
    })

    expect(results).toEqual([
      { bar: 2000, ms: 1999, name: 'cold start, map', pass: true },
      { ms: 1400, name: 'cold start, collection' },
      { ms: 400, name: 'first sync, priority 0' },
      { bar: 15_000, ms: 14_999, name: 'first sync', pass: true },
    ])
  })

  it('misses at the bar', () => {
    const results = measure({ connect: 500, mapRows: 2000, synced: 15_500 })

    expect(results).toEqual([
      { bar: 2000, ms: 2000, name: 'cold start, map', pass: false },
      { bar: 15_000, ms: 15_000, name: 'first sync', pass: false },
    ])
  })

  it('leaves out what has no mark yet', () => {
    expect(measure({ connect: 500 })).toEqual([])
  })
})

describe('median', () => {
  it('takes the middle of 3 and of 5 runs, in any order', () => {
    expect(median([900, 100, 300])).toBe(300)
    expect(median([5, 1, 4, 2, 100])).toBe(4)
  })

  it('has none for no runs', () => {
    expect(median([])).toBeUndefined()
  })
})
