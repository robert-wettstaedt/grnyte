import { describe, expect, it } from 'vitest'
import { pressOf } from './press'

const asked = { canAskAgain: true, granted: false }

describe('pressOf', () => {
  it('asks while the system still asks', () => {
    expect(pressOf(asked, true)).toBe('ask')
  })

  it('follows once the permission is granted', () => {
    expect(pressOf({ canAskAgain: true, granted: true }, true)).toBe('follow')
  })

  it('offers the settings once the system no longer asks', () => {
    expect(pressOf({ canAskAgain: false, granted: false }, true)).toBe('settings')
  })

  it('says that location is off before anything else, whatever the permission', () => {
    expect(pressOf({ canAskAgain: true, granted: true }, false)).toBe('off')
    expect(pressOf(asked, false)).toBe('off')
  })
})
