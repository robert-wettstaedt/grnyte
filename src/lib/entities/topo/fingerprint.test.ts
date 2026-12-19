/**
 * `topoLinesFingerprint` lets a Save prove which line set it replaces. Route ids only, because that
 * is what the delete is keyed on: membership changes the value, a moved line does not.
 */
import { describe, expect, it } from 'vitest'
import { keyedByUuid, offBlockLinesFingerprint, topoLinesFingerprint } from './fingerprint'

describe('topoLinesFingerprint', () => {
  it('is stable across two reads of the same routes', () => {
    expect(topoLinesFingerprint([3, 1, 2])).toBe(topoLinesFingerprint([3, 1, 2]))
  })

  it('tells an empty photo apart from a drawn one, which is what an unloaded editor would post', () => {
    expect(topoLinesFingerprint([])).not.toBe(topoLinesFingerprint([1]))
  })

  it('changes when a line is added, which is the concurrent-edit case it exists for', () => {
    // Two admins on one photo. The second editor loaded [1, 2]; the first drew a line for route 3
    // and saved. Without this the second Save posts [1, 2] and route 3's line is deleted.
    expect(topoLinesFingerprint([1, 2])).not.toBe(topoLinesFingerprint([1, 2, 3]))
  })

  it('changes when one route is swapped for another, which a count does not', () => {
    const loaded = [1, 2, 3]
    const now = [1, 2, 4]

    expect(loaded).toHaveLength(now.length)
    expect(topoLinesFingerprint(loaded)).not.toBe(topoLinesFingerprint(now))
  })

  it('ignores order, because the rows come back in whatever order the query chose', () => {
    expect(topoLinesFingerprint([2, 1])).toBe(topoLinesFingerprint([1, 2]))
  })

  it('collapses a repeated route, because the handler does too', () => {
    // `linesByRoute` is a last-writer-wins Map, so a payload naming one route twice becomes one
    // row. A fingerprint that counted it twice would refuse the save that follows.
    expect(topoLinesFingerprint([1, 1, 2])).toBe(topoLinesFingerprint([1, 2]))
  })

  it('leads with the count, matching the other two fingerprints in the repo', () => {
    expect(topoLinesFingerprint([])).toMatch(/^0-/)
    expect(topoLinesFingerprint([7, 9])).toMatch(/^2-/)
  })
})

describe('keyedByUuid', () => {
  const ROUTE = '3e9c5f6a-0b1d-4e2f-9a4b-5c6d7e8f9a01'
  const save = (routeFk: number) => ({
    lines: [{ path: 'M0.1,0.9 L0.2,0.1', routeFk, topType: 'top' as const }],
    topoId: 1,
    touched: [routeFk],
    was: [{ path: 'M0.5,0.9 L0.6,0.1', routeFk, topType: 'top' }],
    wasLines: { [routeFk]: 'M0.5,0.9 L0.6,0.1' },
  })

  it('sends the same save before and after the route uploads and its serial changes', () => {
    const before = keyedByUuid(save(-7), new Map([[-7, ROUTE]]))
    const after = keyedByUuid(save(42), new Map([[42, ROUTE]]))

    expect(before).toEqual(after)
    expect(after.touched).toEqual([ROUTE])
  })

  it('keeps the serial of a route the device does not hold', () => {
    expect(keyedByUuid(save(42), new Map()).lines[0].routeFk).toBe(42)
  })
})

describe('offBlockLinesFingerprint', () => {
  const a = { path: 'M0 0', route: 'r-1', topoId: 4 }
  const b = { path: 'M1 1', route: 'r-1', topoId: 9 }

  it('hashes two lines of one route on two topos the same in either order', () => {
    expect(offBlockLinesFingerprint([a, b])).toBe(offBlockLinesFingerprint([b, a]))
  })

  it('changes when a line moves to another topo', () => {
    expect(offBlockLinesFingerprint([a, b])).not.toBe(offBlockLinesFingerprint([a, { ...b, topoId: 5 }]))
  })

  it('changes when a line is redrawn', () => {
    expect(offBlockLinesFingerprint([a, b])).not.toBe(offBlockLinesFingerprint([a, { ...b, path: 'M2 2' }]))
  })
})
