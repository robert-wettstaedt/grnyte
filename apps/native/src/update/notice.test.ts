import { describe, expect, it } from 'vitest'
import { notice } from './notice'

const ROW = { optional: '1.2.0', required: '1.1.0' }

describe('notice', () => {
  it('shows nothing at or above the optional version', () => {
    expect(notice({ build: '1.2.0', row: ROW })).toBe('none')
    expect(notice({ build: '1.10.0', row: ROW })).toBe('none')
  })

  it('offers an update below the optional version', () => {
    expect(notice({ build: '1.1.0', row: ROW })).toBe('optional')
  })

  it('requires an update below the required version', () => {
    expect(notice({ build: '1.0.9', row: ROW })).toBe('required')
  })

  it('shows nothing before the row has synced', () => {
    expect(notice({ build: '1.0.0', row: undefined })).toBe('none')
  })

  it('requires an update after a refusal, with no row yet', () => {
    expect(notice({ build: '1.0.0', refusedBelow: '1.1.0', row: undefined })).toBe('required')
  })

  it('requires an update after a refusal while the row on the device still says the build is current', () => {
    expect(notice({ build: '1.2.0', refusedBelow: '1.3.0', row: ROW })).toBe('required')
  })

  it('requires an update after a refusal that named no version', () => {
    expect(notice({ build: '1.2.0', refusedBelow: null, row: ROW })).toBe('required')
  })
})
