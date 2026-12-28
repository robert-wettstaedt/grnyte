import { AREA_ZOOMS, SECTOR_ZOOMS } from '@grnyte/shared/map/markers/fade'
import { describe, expect, it } from 'vitest'
import type { Place } from '../places/places'
import { isDue, nextPictures, picturesFor } from './imageQueue'

const place = (key: string, kind: Place['kind'], zooms: Place['zooms'], count: number): Place => ({
  at: [10, 50],
  count,
  grades: new Map([[12, count]]),
  id: count,
  key,
  kind,
  name: key,
  text: String(count),
  zooms,
})

const PLACES = [
  place('block-1', 'block', { fullFrom: 14 }, 1),
  place('area-2', 'sector', SECTOR_ZOOMS, 2),
  place('area-3', 'area', AREA_ZOOMS, 3),
  place('area-4', 'sector', SECTOR_ZOOMS, 2),
]

const keys = (zoom: number) => picturesFor(PLACES, 'light', zoom).map(({ place }) => place.key)

describe('picturesFor', () => {
  it('draws the tier in view first, then the next one in, then the ones further out', () => {
    expect(keys(9)).toEqual(['area-3', 'area-2', 'block-1'])
    expect(keys(12)).toEqual(['area-2', 'block-1', 'area-3'])
    expect(keys(15)).toEqual(['block-1', 'area-2', 'area-3'])
  })

  it('asks once for an image two places share, and for nothing without places', () => {
    const pictures = picturesFor(PLACES, 'light', 12)
    expect(pictures.map(({ name }) => name)).toEqual([...new Set(pictures.map(({ name }) => name))])
    expect(picturesFor([], 'dark', 12)).toEqual([])
  })
})

describe('isDue', () => {
  const [shown, next, far] = picturesFor(PLACES, 'light', 12)

  it('hands over what shows now as soon as it is drawn, and marks only that as shown', () => {
    expect([shown.shown, next.shown, far.shown]).toEqual([true, false, false])
    expect(isDue([shown], [next, far], 10)).toBe(true)
  })

  it('waits for a full batch or the end after that, and with nothing drawn', () => {
    expect(isDue([next], [far], 10)).toBe(false)
    expect(isDue([next], [far], 1)).toBe(true)
    expect(isDue([next, far], [], 10)).toBe(true)
    expect(isDue([], [], 10)).toBe(false)
    expect(isDue([next], [shown], 10)).toBe(false)
  })
})

describe('nextPictures', () => {
  it('hands out a small group and nothing twice', () => {
    const drawn = new Set<string>()
    const wanted = picturesFor(PLACES, 'light', 12)
    const first = nextPictures(wanted, drawn, 2)
    expect(first.map(({ place }) => place.key)).toEqual(['area-2', 'block-1'])
    for (const { name } of first) drawn.add(name)
    expect(nextPictures(wanted, drawn, 2).map(({ place }) => place.key)).toEqual(['area-3'])
    drawn.add(wanted[2].name)
    expect(nextPictures(wanted, drawn, 2)).toEqual([])
  })

  it('hands a second map what shows now first, although an earlier map drew everything', () => {
    const wanted = picturesFor(PLACES, 'light', 12)
    const ready = new Set(wanted.map(({ name }) => name))
    const first = nextPictures(wanted, new Set(), 1, ready)
    expect(first.map(({ place }) => place.key)).toEqual(['area-2'])
    const sent = new Set(first.map(({ name }) => name))
    expect(nextPictures(wanted, sent, 1, ready).map(({ place }) => place.key)).toEqual(['block-1', 'area-3'])
  })

  it('draws what shows now before it hands out what is ready and does not show', () => {
    const wanted = picturesFor(PLACES, 'light', 12)
    const ready = new Set([wanted[1].name, wanted[2].name])
    expect(nextPictures(wanted, new Set(), 1, ready).map(({ name }) => name)).toEqual([wanted[0].name])
    expect(nextPictures(wanted, new Set([wanted[0].name]), 1, ready).map(({ name }) => name)).toEqual([...ready])
  })

  it('asks for one image when a summary changes', () => {
    const drawn = new Set(picturesFor(PLACES, 'light', 12).map(({ name }) => name))
    const changed = [...PLACES.slice(0, 3), place('area-4', 'sector', SECTOR_ZOOMS, 5)]
    expect(nextPictures(picturesFor(changed, 'light', 12), drawn, 10).map(({ place }) => place.key)).toEqual(['area-4'])
  })
})
