import { describe, expect, it } from 'vitest'
import { namesPlaces, wantsWhole } from './note'

describe('wantsWhole', () => {
  it.each(['See !routes:12!', '[Topo](/routes/12)', 'https://example.com', 'www.example.com', 'ada@example.com'])(
    'is true for a link, which only the whole note follows: %s',
    (note) => expect(wantsWhole(note)).toBe(true),
  )

  it.each(['##### Beta', '```\nleft heel\n```', '> ```\n> left heel\n> ```', '    left heel'])(
    'is true for a block that is set smaller than its preview, so its height does not tell: %s',
    (note) => expect(wantsWhole(note)).toBe(true),
  )

  it('is false for plain text', () => {
    expect(wantsWhole('Beta: left heel! 7A at most.')).toBe(false)
  })
})

describe('namesPlaces', () => {
  it('knows a note whose names are read from the device', () => {
    expect(namesPlaces('Left of !Routes:12!.')).toBe(true)
    expect(namesPlaces('Left of [Riss](/routes/12)!')).toBe(false)
  })
})
