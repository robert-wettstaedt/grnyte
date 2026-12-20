import { matchesText } from '#powersync/text'
import { describe, expect, it } from 'vitest'

const row = { description: 'Sit start, see !blocks:12!', name: 'Ölberg Traverse' }

describe('matchesText', () => {
  it('matches content in the name or description, ignoring case', () => {
    expect(matchesText({ content: 'ölberg' })(row)).toBe(true)
    expect(matchesText({ content: 'SIT START' })(row)).toBe(true)
    expect(matchesText({ content: 'roof' })(row)).toBe(false)
  })

  it('matches a prefix at the start of the name only', () => {
    expect(matchesText({ namePrefix: 'öl' })(row)).toBe(true)
    expect(matchesText({ namePrefix: 'traverse' })(row)).toBe(false)
  })

  it('matches a reference token in the description only', () => {
    expect(matchesText({ references: '!blocks:12!' })(row)).toBe(true)
    expect(matchesText({ references: '!blocks:12!' })({ description: null, name: '!blocks:12!' })).toBe(false)
  })

  it('needs every given filter, and a row without text matches no needle', () => {
    expect(matchesText({ content: 'sit', namePrefix: 'tra' })(row)).toBe(false)
    expect(matchesText({})({})).toBe(true)
    expect(matchesText({ content: 'a' })({})).toBe(false)
  })
})
