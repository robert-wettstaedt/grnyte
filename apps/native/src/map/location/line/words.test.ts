import { describe, expect, it, vi } from 'vitest'
import { wordsOf } from './words'

const region = vi.hoisted(() => ({ code: 'DE' }))
vi.mock('expo-localization', () => ({ getLocales: () => [{ regionCode: region.code }] }))

describe('wordsOf', () => {
  it("writes the distance in the units of the phone's region", () => {
    region.code = 'DE'
    expect(wordsOf({ kind: 'away', metres: 5000 }, false)).toEqual({ kind: 'distance', words: '5 km away' })
    region.code = 'US'
    expect(wordsOf({ kind: 'away', metres: 5000 }, false)).toEqual({ kind: 'distance', words: '3.1 mi away' })
  })

  it('offers the distance, and says that it is locating once asked', () => {
    expect(wordsOf({ kind: 'ask' }, false)).toEqual({ kind: 'ask', words: 'Show distance' })
    expect(wordsOf({ kind: 'ask' }, true)).toEqual({ kind: 'waiting', words: 'Locating…' })
  })

  it('says that the reader is there', () => {
    expect(wordsOf({ kind: 'here' }, false)).toEqual({ kind: 'distance', words: 'You’re here' })
  })
})
