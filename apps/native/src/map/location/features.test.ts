import { resolutionAt } from '@grnyte/shared/geo/mercator'
import { describe, expect, it } from 'vitest'
import { circleZoom, isOld, isStale, positionFeatures, ringAround } from './features'

/** One degree of latitude, and of longitude at the equator, in metres. */
const DEGREE = 111_319.49

describe('circleZoom', () => {
  /** A circle that fills 480 points at zoom 10 on the equator, air included. */
  const accuracy = (480 * resolutionAt(10)) / 2.4

  it('is the zoom at which the circle fills the points', () => {
    expect(circleZoom({ accuracy, approximate: true, at: [11, 0] }, 480)).toBeCloseTo(10, 6)
  })

  it('is one zoom further out at 60 degrees north, where the map is stretched to double', () => {
    expect(circleZoom({ accuracy, approximate: true, at: [11, 60] }, 480)).toBeCloseTo(9, 6)
  })

  it('is none for an exact position, and without one', () => {
    expect(circleZoom({ accuracy, approximate: false, at: [11, 0] }, 480)).toBeUndefined()
    expect(circleZoom({ approximate: true, at: [11, 0] }, 480)).toBeUndefined()
    expect(circleZoom(undefined, 480)).toBeUndefined()
  })

  it('is none for less room than a circle needs', () => {
    expect(circleZoom({ accuracy, approximate: true, at: [11, 0] }, 0)).toBeUndefined()
    expect(circleZoom({ accuracy, approximate: true, at: [11, 0] }, -140)).toBeUndefined()
    expect(circleZoom({ accuracy, approximate: true, at: [11, 0] }, 45)).toBeUndefined()
  })
})

describe('ringAround', () => {
  it('starts north of the point by the metres asked for, and closes', () => {
    const ring = ringAround([11, 0], DEGREE)
    expect(ring[0][0]).toBeCloseTo(11, 6)
    expect(ring[0][1]).toBeCloseTo(1, 4)
    expect(ring.at(-1)).toEqual(ring[0])
  })

  it('reaches twice as many degrees east at 60 degrees north, where a degree is half as long', () => {
    const east = ringAround([11, 60], DEGREE)[16]
    expect(east[0]).toBeCloseTo(13, 4)
    expect(east[1]).toBeCloseTo(60, 6)
  })
})

describe('positionFeatures', () => {
  it('is the uncertainty as an area and the point with its heading', () => {
    const { features } = positionFeatures({ accuracy: 12, approximate: false, at: [11, 47], heading: 90 })
    expect(features.map(({ geometry, properties }) => [geometry.type, properties])).toEqual([
      ['Polygon', { part: 'circle', stale: false }],
      ['Point', { approximate: false, heading: 90, part: 'point', stale: false }],
    ])
    expect(features[1].geometry).toEqual({ coordinates: [11, 47], type: 'Point' })
  })

  it('leaves the heading out while there is none, so no cone is drawn', () => {
    const [{ properties }] = positionFeatures({ approximate: true, at: [11, 47] }).features
    expect(properties).toEqual({ approximate: true, part: 'point', stale: false })
  })

  it('draws no area for a fix of unknown uncertainty', () => {
    expect(positionFeatures({ accuracy: 0, approximate: false, at: [11, 47] }).features).toHaveLength(1)
  })

  it('draws no cone without a heading', () => {
    const [, { properties }] = positionFeatures({ accuracy: 12, approximate: false, at: [11, 47] }).features
    expect(properties).not.toHaveProperty('heading')
  })

  it('marks an old position, and leaves its heading out', () => {
    const position = { accuracy: 12, approximate: false, at: [11, 47] as [number, number], heading: 90, stale: true }
    expect(positionFeatures(position).features.map(({ properties }) => properties)).toEqual([
      { part: 'circle', stale: true },
      { approximate: false, part: 'point', stale: true },
    ])
  })

  it('never marks an approximate position as old', () => {
    const position = { accuracy: 2000, approximate: true, at: [11, 47] as [number, number], stale: true }
    expect(positionFeatures(position).features.map(({ properties }) => properties?.stale)).toEqual([false, false])
  })

  it('is empty without a position', () => {
    expect(positionFeatures(undefined).features).toEqual([])
  })
})

describe('isOld', () => {
  it('counts a position as old ten minutes after the system took it', () => {
    expect(isOld(1000, 601_000)).toBe(false)
    expect(isOld(1000, 601_001)).toBe(true)
  })
})

describe('isStale', () => {
  it('counts a position as old after twenty seconds without a new one', () => {
    expect(isStale(1000, 21_000)).toBe(false)
    expect(isStale(1000, 21_001)).toBe(true)
  })

  it('counts a position from before a pause as old, whatever the clock says', () => {
    expect(isStale(-Infinity, 0)).toBe(true)
  })
})
