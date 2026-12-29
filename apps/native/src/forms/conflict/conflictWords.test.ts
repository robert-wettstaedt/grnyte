import { expect, it } from 'vitest'
import { authorOf, conflictWords, theirsOf } from './conflictWords'

const NOW = Date.parse('2026-05-01T12:00:00Z')
const at = NOW - 2 * 60 * 60 * 1000
const anna = { at, author: 'Anna', you: false }

it('names who changed the field and when, and calls their version by the name', () => {
  expect(conflictWords(anna, NOW)).toEqual({
    said: 'Anna, 2\u00a0hours ago',
    theirs: 'Anna',
  })
})

it('says it was the person themself, from another device', () => {
  const words = conflictWords({ ...anna, you: true }, NOW)
  expect(words.said).toBe('Your other device, 2\u00a0hours ago')
  expect(words.theirs).toBe('Theirs')
})

it.each([null, undefined, ''])('names nobody without a name (%j)', (author) => {
  const words = conflictWords({ ...anna, author }, NOW)
  expect(words.said).toBe('Someone else, 2\u00a0hours ago')
  expect(words.theirs).toBe('Theirs')
})

it('leaves the time out when it is not known', () => {
  expect(conflictWords({ ...anna, at: null }, NOW)).toEqual({
    said: 'Anna',
    theirs: 'Anna',
  })
})

it('waits for a name only while it can still arrive', () => {
  const people = [{ nid: 2, username: 'Anna' }]
  expect(authorOf(2, people, false)).toBe('Anna')
  expect(authorOf(3, people, false)).toBeUndefined()
  expect(authorOf(3, people, true)).toBeNull()
  expect(authorOf(null, people, false)).toBeNull()
})

it('calls the other version by the name alone, without a time', () => {
  expect(theirsOf({ author: 'Anna', you: false })).toBe('Anna')
  expect(theirsOf({ author: 'Anna', you: true })).toBe('Theirs')
  expect(theirsOf({ author: null, you: false })).toBe('Theirs')
})
