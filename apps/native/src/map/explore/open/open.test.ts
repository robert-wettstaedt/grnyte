import { describe, expect, it } from 'vitest'
import { CRAG } from '../../markers/fixture'
import { entityOf, openPlace } from './open'

const area = (nid: number) => ({ name: `area ${nid}`, nid, parent_fk: null, parking: null, type: 'area' })
const found = (key: string) => CRAG.find((place) => place.key === key)!

describe('openPlace', () => {
  it('is the place as the map draws it now', () => {
    const place = { ...found('block-1'), count: 99 }
    expect(openPlace('block-1', place, { areas: [], places: CRAG })).toBe(found('block-1'))
  })

  it('is an area as it was opened, while a filter leaves it no marker', () => {
    const place = found('area-1')
    expect(openPlace('area-1', place, { areas: [area(1)], places: [] })).toBe(place)
  })

  it('is never another place that was seen before', () => {
    expect(openPlace('area-1', found('block-1'), { areas: [area(1)], places: [] })).toBeUndefined()
  })

  it('is nothing once its row is gone', () => {
    expect(openPlace('area-1', found('area-1'), { areas: [area(2)], places: [] })).toBeUndefined()
    expect(openPlace('block-1', found('block-1'), { areas: [area(1)], places: [] })).toBeUndefined()
  })
})

it('entityOf names what a narrowed map keeps, and never parking', () => {
  expect(entityOf('area-3')).toEqual({ id: 3, kind: 'areas' })
  expect(entityOf('block-12')).toEqual({ id: 12, kind: 'blocks' })
  expect(entityOf('area--5')).toEqual({ id: -5, kind: 'areas' })
  expect(entityOf('parking-1')).toBeNull()
  expect(entityOf()).toBeNull()
})
