import { describe, expect, it } from 'vitest'
import { loadEmoji, rowsOf, searchEmoji } from './search'

const found = async (locale: 'de' | 'en', term: string) =>
  searchEmoji(await loadEmoji(locale, 16), term).map(({ emoji }) => emoji)

describe('loadEmoji', () => {
  it('leaves out what the system is too old to draw, and the parts of other emoji', async () => {
    const all = await loadEmoji('en', 14)
    expect(all.some(({ emoji }) => emoji === '🫨')).toBe(false)
    expect((await loadEmoji('en', 15)).some(({ emoji }) => emoji === '🫨')).toBe(true)
    expect(all.some(({ emoji }) => emoji === '🏻')).toBe(false)
  })

  it('has every emoji in the form the server takes', async () => {
    // The data writes a hand with a selector that Unicode's own list does not have.
    expect((await loadEmoji('en', 16)).some(({ emoji }) => emoji === '✋')).toBe(true)
    expect((await loadEmoji('en', 16)).some(({ emoji }) => emoji === '❤️')).toBe(true)
  })
})

describe('searchEmoji', () => {
  it('finds a word by its start, in either language', async () => {
    expect(await found('en', 'climb')).toContain('🧗')
    expect(await found('de', 'Klett')).toContain('🧗')
    expect(await found('en', 'limb')).not.toContain('🧗')
  })

  it('needs every word', async () => {
    expect(await found('en', 'red heart')).toContain('❤️')
    expect(await found('en', 'red heart')).not.toContain('💙')
  })

  it('gives all without a word', async () => {
    expect(searchEmoji(await loadEmoji('en', 16), '  ')).toHaveLength((await loadEmoji('en', 16)).length)
  })

  it('finds a pasted emoji, and nothing for a sign', async () => {
    expect(await found('en', ' ❤️ ')).toEqual(['❤️'])
    expect(await found('en', 'ℹ️')).toEqual(['ℹ️'])
    expect(await found('en', '👍🏽')).toEqual(['👍'])
    expect(await found('en', '!')).toEqual([])
  })
})

describe('rowsOf', () => {
  it('starts a row of its own for each group', async () => {
    const [a, b, c] = await loadEmoji('en', 16)
    const other = { ...a!, group: 9 }
    expect(rowsOf([a!, b!, c!, other], 2)).toEqual([
      { cells: [a, b], opens: a!.group },
      { cells: [c], opens: undefined },
      { cells: [other], opens: 9 },
    ])
    expect(rowsOf([a!], 0)).toEqual([])
  })
})
