import { describe, expect, it } from 'vitest'
import { toReader } from '../../../account/reader'
import { wordsOf } from './words'

describe('wordsOf', () => {
  it.each([
    { phone: 'US', setting: 'metric', words: '5 km away' },
    { phone: 'DE', setting: 'imperial', words: '3.1 mi away' },
  ])('writes the distance in the $setting units a person chose, on a phone in $phone', ({ phone, setting, words }) => {
    const { imperial } = toReader({ nid: 1, unit_system: setting }, [], phone)
    expect(wordsOf({ kind: 'away', metres: 5000 }, false, imperial)).toEqual({ kind: 'distance', words })
  })

  it('offers the distance, and says that it is locating once asked', () => {
    expect(wordsOf({ kind: 'ask' }, false, false)).toEqual({ kind: 'ask', words: 'Show distance' })
    expect(wordsOf({ kind: 'ask' }, true, false)).toEqual({ kind: 'waiting', words: 'Locating…' })
  })

  it('says that the reader is there', () => {
    expect(wordsOf({ kind: 'here' }, false, false)).toEqual({ kind: 'distance', words: 'You’re here' })
  })
})
