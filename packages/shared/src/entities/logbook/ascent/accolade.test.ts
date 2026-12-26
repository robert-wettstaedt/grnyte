import { parseAccolade } from '#entities/logbook/ascent/accolade'
import { describe, expect, it } from 'vitest'

/**
 * The read side of the column, which must never throw: it is written by one function and read by
 * one card, but it is still text in a database that an older release or a hand edit can have
 * written. Anything it cannot vouch for reads as "no claim" rather than taking the feed down.
 */
describe('parseAccolade', () => {
  it('round-trips the two claims it writes', () => {
    expect(parseAccolade(JSON.stringify({ kind: 'ceiling' }))).toEqual({ kind: 'ceiling' })
    expect(parseAccolade(JSON.stringify({ days: 89, kind: 'project', sessions: 5 }))).toEqual({
      days: 89,
      kind: 'project',
      sessions: 5,
    })
  })

  it.each([
    ['nothing stored', null],
    ['an undefined column', undefined],
    ['an empty string', ''],
  ])('reads %s as no claim', (_label, stored) => {
    expect(parseAccolade(stored)).toBeUndefined()
  })

  it.each([
    ['a half-written value', '{"kind":"proj'],
    ['text that is not JSON at all', 'ceiling'],
  ])('reads %s as no claim rather than throwing', (_label, stored) => {
    expect(() => parseAccolade(stored)).not.toThrow()
    expect(parseAccolade(stored)).toBeUndefined()
  })

  it.each([
    ['a JSON number', '3'],
    ['a JSON null', 'null'],
    ['a JSON string', '"ceiling"'],
  ])('reads %s as no claim, having parsed but not to an object', (_label, stored) => {
    expect(parseAccolade(stored)).toBeUndefined()
  })

  it('reads a kind it does not know as no claim', () => {
    // An older shape, or one a later release writes and this one has not learned.
    expect(parseAccolade(JSON.stringify({ kind: 'onsight' }))).toBeUndefined()
  })

  it.each([
    ['no days', { kind: 'project', sessions: 5 }],
    ['no sessions', { days: 89, kind: 'project' }],
    ['days as a string', { days: '89', kind: 'project', sessions: 5 }],
  ])('reads a project claim with %s as no claim', (_label, stored) => {
    // Not a partial claim: the card renders `days` and `sessions`, so half of one is not a claim.
    expect(parseAccolade(JSON.stringify(stored))).toBeUndefined()
  })
})
