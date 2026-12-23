import { describe, expect, it } from 'vitest'
import { resolvePhase } from './resource.svelte'

/** Online, rows on hand, confirmed. Each test bends one thing. */
const base = { excluded: false, online: true, rawEmpty: false, settled: true, status: 'ready' } as const

describe('resolvePhase', () => {
  it('answers a confirmed query with rows', () => {
    expect(resolvePhase(base)).toEqual({ empty: false, kind: 'answered' })
  })

  it('answers a confirmed query with none as empty, which only an answer may claim', () => {
    expect(resolvePhase({ ...base, rawEmpty: true })).toEqual({ empty: true, kind: 'answered' })
  })

  it('is arriving while rows are on screen online and more may come', () => {
    expect(resolvePhase({ ...base, settled: false })).toEqual({ kind: 'arriving' })
  })

  it('is loading while nothing is on hand online', () => {
    expect(resolvePhase({ ...base, rawEmpty: true, settled: false, status: 'loading' })).toEqual({
      kind: 'loading',
    })
  })

  it('is partial offline with rows never confirmed: shown, but neither arriving nor answered', () => {
    expect(resolvePhase({ ...base, online: false, settled: false })).toEqual({ kind: 'partial' })
  })

  it('stays answered when the socket parks after the answer', () => {
    expect(resolvePhase({ ...base, online: false })).toEqual({ empty: false, kind: 'answered' })
  })

  it('answers empty offline once the preload that keeps it finished', () => {
    const kept = { ...base, online: false, rawEmpty: true, settled: true, status: 'loading' } as const
    expect(resolvePhase(kept)).toEqual({ empty: true, kind: 'answered' })
  })

  it('is unavailable offline when never synced, not loading forever', () => {
    const gone = { excluded: false, online: false, rawEmpty: true, settled: false, status: 'loading' } as const
    expect(resolvePhase(gone)).toEqual({ excluded: false, kind: 'unavailable' })
  })

  it('is unavailable as excluded for data never kept, even with a fragment on hand', () => {
    const fragment = { ...base, excluded: true, online: false, settled: false } as const
    expect(resolvePhase(fragment)).toEqual({ excluded: true, kind: 'unavailable' })
  })

  it('is still just data when online, excluded or not', () => {
    expect(resolvePhase({ ...base, excluded: true, settled: false })).toEqual({ kind: 'arriving' })
  })

  it('reports an error over anything else', () => {
    expect(resolvePhase({ ...base, status: 'error' })).toEqual({ kind: 'error' })
  })
})
