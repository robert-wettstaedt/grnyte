import { orderFingerprint } from '#entities/device/fingerprint'
import { offBlockLinesFingerprint } from '#entities/device/offBlockLines'
import { describe, expect, it } from 'vitest'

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

  // A queued write keeps its hash across an update, and the server compares it.
  it('hashes as every released version does', () => {
    expect(offBlockLinesFingerprint([a, b])).toBe('2-1ke0iki')
    expect(orderFingerprint([3, 'u-1', 12])).toBe('qnm4gs')
  })
})
