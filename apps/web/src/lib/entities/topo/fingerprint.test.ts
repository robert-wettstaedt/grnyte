import { describe, expect, it } from 'vitest'
import { offBlockLinesFingerprint } from './fingerprint'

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
