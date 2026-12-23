import { describe, expect, it } from 'vitest'
import { CRAG } from '../markers/fixture'
import { askedFor, entityOf, openPlace, requestOf, settled } from './open'

const area = (nid: number) => ({ name: `area ${nid}`, nid, parent_fk: null, parking: null, type: 'area' })
const found = (key: string) => CRAG.find((place) => place.key === key)!

describe('openPlace', () => {
  it('is the place as the map draws it now', () => {
    const place = { ...found('block-1'), count: 99 }
    expect(openPlace({ key: 'block-1', place }, { areas: [], places: CRAG })).toBe(found('block-1'))
  })

  it('is an area as it was opened, while a filter leaves it no marker', () => {
    const place = found('area-1')
    expect(openPlace({ key: 'area-1', place }, { areas: [area(1)], places: [] })).toBe(place)
  })

  it('is nothing once its row is gone', () => {
    expect(openPlace({ key: 'area-1', place: found('area-1') }, { areas: [area(2)], places: [] })).toBeUndefined()
    expect(openPlace({ key: 'block-1', place: found('block-1') }, { areas: [area(1)], places: [] })).toBeUndefined()
  })
})

it('entityOf names what a narrowed map keeps, and never parking', () => {
  expect(entityOf('area-3')).toEqual({ id: 3, kind: 'areas' })
  expect(entityOf('block-12')).toEqual({ id: 12, kind: 'blocks' })
  expect(entityOf('parking-1')).toBeNull()
  expect(entityOf()).toBeNull()
})

describe('a place asked for', () => {
  it('is one more request each time, whichever place it is', () => {
    const first = askedFor(undefined, 'area-1')
    expect(requestOf(first)).toEqual({ key: 'area-1', request: 1 })
    expect(requestOf(askedFor(first, 'area-1'))).toEqual({ key: 'area-1', request: 2 })
    expect(requestOf(askedFor(first, 'block-1'))).toEqual({ key: 'block-1', request: 2 })
  })

  it('is no request after a tap, or with nothing open', () => {
    expect(requestOf({ key: 'block-1', place: found('block-1') })).toBeUndefined()
    expect(requestOf(undefined)).toBeUndefined()
  })
})

describe('settled', () => {
  it('keeps the place once the map has it, and then stays the same', () => {
    const asked = askedFor(undefined, 'block-1')
    const place = found('block-1')
    const kept = settled(asked, place)
    expect(kept).toEqual({ ...asked, place })
    expect(settled(kept, { ...place, count: 99 })).toBe(kept)
  })

  it('waits while the map does not have it', () => {
    const asked = askedFor(undefined, 'block-1')
    expect(settled(asked, undefined)).toBe(asked)
    expect(settled(undefined, undefined)).toBeUndefined()
  })
})
