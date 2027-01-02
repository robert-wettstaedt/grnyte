import { describe, expect, it } from 'vitest'
import { RESULTS } from '../../place/history/history'
import { spokenOf } from './spoken'

const RESULT = { id: 1, kind: 'area', name: 'Egg', score: 100, where: '' } as const
const found = { pending: false, results: [RESULT], search: 'egg', state: 'results' } as const
const none = { ...found, results: [], state: 'none' } as const

const typing = { typing: true, visits: [] }
const page = { typing: false, visits: [{ id: 1, key: RESULTS }] }
const place = { typing: false, visits: [...page.visits, { id: 2, key: 'area-1' }] }

describe('spokenOf', () => {
  it('says how many there are, while typing and once the results have their page', () => {
    expect(spokenOf(found, typing)).toContain('1')
    expect(spokenOf(found, page)).toBe(spokenOf(found, typing))
  })

  it('says nothing of an answer to an older text', () => {
    expect(spokenOf({ ...found, pending: true }, typing)).toBe('')
    expect(spokenOf({ ...none, pending: true }, typing)).toBe('')
  })

  it('says that nothing was found only while typing: the page of the results has a notice that speaks', () => {
    expect(spokenOf(none, typing)).toContain('egg')
    expect(spokenOf(none, page)).toBe('')
  })

  it('leaves the wait to the list', () => {
    expect(spokenOf({ ...none, state: 'syncing' }, typing)).toBe('')
  })

  it('is silent under a place opened from the results, without ending the search', () => {
    expect(spokenOf(found, place)).toBe('')
  })

  it('still speaks while typing over an open place', () => {
    expect(spokenOf(found, { ...place, typing: true })).toContain('1')
  })

  it('ends with the search, and with an emptied field', () => {
    expect(spokenOf(found, { typing: false, visits: [] })).toBeUndefined()
    expect(spokenOf(found, { typing: false, visits: [{ id: 1, key: 'area-1' }] })).toBeUndefined()
    expect(spokenOf({ ...found, state: 'recents' }, typing)).toBeUndefined()
  })
})
