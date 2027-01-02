import { describe, expect, it } from 'vitest'
import { left, newVisit, seen, shown } from './visit'

const at = (second: number) => new Date(second * 1000).toISOString()
const unread = (nid: number) => ({ created_at: at(nid), nid, read_at: null })
const read = (nid: number) => ({ created_at: at(nid), nid, read_at: at(100) })

describe('shown', () => {
  it('marks up to the newest row, in whole milliseconds, when one is unread', () => {
    const rows = [{ created_at: '2026-11-01T10:00:00.123456Z', nid: 2, read_at: at(100) }, unread(1)]
    expect(shown(newVisit(), rows, false).upTo).toBe(Date.parse('2026-11-01T10:00:00.123Z'))
  })

  it('marks nothing when nothing is unread, or nothing is there', () => {
    expect(shown(newVisit(), [read(2), read(1)], false).upTo).toBeUndefined()
    expect(shown(newVisit(), [], false).upTo).toBeUndefined()
  })

  it('marks again while the inbox settles only for a newer row', () => {
    const first = shown(newVisit(), [unread(1)], false)
    expect(shown(first.visit, [unread(1)], false).upTo).toBeUndefined()
    expect(shown(first.visit, [unread(2), unread(1)], false).upTo).toBe(2000)
  })

  it('leaves unread what arrives after the inbox settled', () => {
    const settled = shown(newVisit(), [unread(1)], true)
    expect(settled.upTo).toBe(1000)
    expect(shown(settled.visit, [unread(2), unread(1)], true).upTo).toBeUndefined()
  })

  it('closes a visit that settles empty, so that what arrives then stays unread', () => {
    const { visit } = shown(newVisit(), [], true)
    expect(shown(visit, [unread(1)], true).upTo).toBeUndefined()
  })

  it('closes a visit that settles with the same rows', () => {
    const first = shown(newVisit(), [unread(1)], false)
    const { visit } = shown(first.visit, [unread(1)], true)
    expect(shown(visit, [unread(2), unread(1)], true).upTo).toBeUndefined()
  })

  it('marks a row of a kind the build does not know, also when it is the only unread one', () => {
    const poke = { ...unread(3), source_type: 'poke' }
    expect(shown(newVisit(), [poke, read(1)], true).upTo).toBe(3000)
  })

  it('hands back the same visit when nothing changed, so that a reader of it does not render again', () => {
    const { visit } = shown(newVisit(), [unread(1)], false)
    expect(shown(visit, [unread(1)], false).visit).toBe(visit)
  })
})

describe('left', () => {
  it('marks once more for a visit that never settled', () => {
    const { visit } = shown(newVisit(), [unread(1)], false)
    expect(left(visit, [unread(2), unread(1)])).toBe(2000)
    expect(left(newVisit(), [unread(1)])).toBe(1000)
  })

  it('marks nothing after the inbox settled, nor without a newer row', () => {
    expect(left(shown(newVisit(), [unread(1)], true).visit, [unread(2), unread(1)])).toBeUndefined()
    expect(left(shown(newVisit(), [unread(1)], false).visit, [unread(1)])).toBeUndefined()
  })
})

describe('seen', () => {
  it('keeps a row new for the visit once it was seen unread, before any read has answered', () => {
    const visit = seen(newVisit(), [unread(2), read(1)])
    expect([...visit.unread]).toEqual([2])
    expect([...seen(visit, [read(2), read(1)]).unread]).toEqual([2])
  })

  it('adds what arrives unread later', () => {
    expect([...seen(seen(newVisit(), [unread(1)]), [unread(2), read(1)]).unread]).toEqual([1, 2])
  })

  it('hands back the same visit when no row is newly unread', () => {
    const visit = seen(newVisit(), [unread(1)])
    expect(seen(visit, [unread(1)])).toBe(visit)
  })
})
