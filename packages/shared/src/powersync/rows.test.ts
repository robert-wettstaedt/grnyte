import { changedRows, json, ms, sameRows, toStoredRow, toZeroRow, unwrapParents } from '#powersync/rows'
import { describe, expect, it } from 'vitest'

describe('changedRows', () => {
  it('emits the first result even when empty, then only a change', () => {
    const compare = changedRows<{ id: number }>()
    expect(compare.checkEquality([], [])).toBe(false)
    expect(compare.checkEquality([], [])).toBe(true)
    expect(compare.checkEquality([{ id: 1 }], [{ id: 1 }])).toBe(true)
    expect(compare.checkEquality([{ id: 1 }], [{ id: 2 }])).toBe(false)
  })
})

describe('json', () => {
  it('parses text and answers null for anything else', () => {
    expect(json('{"a":[1]}')).toEqual({ a: [1] })
    expect(json(null)).toBeNull()
    expect(json(3)).toBeNull()
  })
})

describe('ms', () => {
  it('reads a timestamp as epoch ms, cutting microseconds', () => {
    expect(ms('2026-01-02T03:04:05.123456Z')).toBe(Date.UTC(2026, 0, 2, 3, 4, 5, 123))
    expect(ms('2026-01-02')).toBe(Date.UTC(2026, 0, 2))
    expect(ms(null)).toBeNull()
  })
})

describe('sameRows', () => {
  it('compares length and each row by value', () => {
    expect(sameRows([{ a: 1 }], [{ a: 1 }])).toBe(true)
    expect(sameRows([{ a: 1 }], [{ a: 2 }])).toBe(false)
    expect(sameRows([{ a: 1 }], [{ a: 1 }, { a: 1 }])).toBe(false)
    expect(sameRows([], [])).toBe(true)
  })
})

describe('toZeroRow', () => {
  it('renames columns and converts each kind, null staying null', () => {
    const row = toZeroRow('reactions', {
      body: 'hi',
      created_at: '2026-01-02T00:00:00.000Z',
      deleted_at: null,
      feed_recent: 1,
      nid: 7,
      pending: 0,
    })
    expect(row).toMatchObject({
      body: 'hi',
      createdAt: Date.UTC(2026, 0, 2),
      deletedAt: null,
      feedRecent: true,
      id: 7,
      pending: false,
    })
    expect(row).not.toHaveProperty('nid')
    expect(toZeroRow('areas', { geo_paths: '[[1,2]]' })).toMatchObject({ geoPaths: [[1, 2]], name: null })
  })
})

describe('unwrapParents', () => {
  it('turns each one-row parent array into a nested object', () => {
    expect(unwrapParents({ id: 1, parent: [{ id: 2, parent: [] }] })).toEqual({
      id: 1,
      parent: { id: 2, parent: undefined },
    })
    expect(unwrapParents({ id: 1 })).toEqual({ id: 1, parent: undefined })
    expect(unwrapParents(undefined)).toBeUndefined()
  })
})

describe('toStoredRow', () => {
  it('gives back the stored row of a Zero row, each kind converted and null staying null', () => {
    const stored = {
      created_at: '2026-01-02T03:04:05.123Z',
      geo_paths: '{"a":[1]}',
      name: 'Rampe',
      nid: 7,
      parent_fk: null,
      pending: 1,
    }
    const back = toStoredRow('areas', toZeroRow('areas', stored))
    expect(back).toMatchObject(stored)
    expect(toStoredRow('areas', toZeroRow('areas', { ...stored, pending: 0 }))).toMatchObject({ pending: 0 })
    expect(toZeroRow('areas', back)).toEqual(toZeroRow('areas', stored))
  })
})
