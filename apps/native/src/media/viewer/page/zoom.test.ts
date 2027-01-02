import { describe, expect, it } from 'vitest'
import { doubleTapped, FIT, fitted, inContent, largest, pinned, zoomedAbout } from './zoom'

const BOX = { height: 800, width: 400 }
/** A 4:3 photo in the box: as wide as it, 300 high. */
const PHOTO = fitted(BOX, 4 / 3)

describe('fitted', () => {
  it('fits a wide photo to the width and a tall one to the height', () => {
    expect(fitted(BOX, 4 / 3)).toEqual({ height: 300, width: 400 })
    expect(fitted(BOX, 1 / 4)).toEqual({ height: 800, width: 200 })
  })

  it('takes the whole box while the shape is unknown', () => {
    expect(fitted(BOX, undefined)).toEqual(BOX)
  })
})

describe('largest', () => {
  it('is four times, or more when the photo covers the box only later', () => {
    expect(largest(BOX, PHOTO)).toBe(4)
    expect(largest(BOX, { height: 100, width: 400 })).toBe(8)
  })
})

describe('pinned', () => {
  it('stops at the photo’s edges and centres an axis that fits', () => {
    expect(pinned({ scale: 2, x: 900, y: 50 }, BOX, PHOTO)).toEqual({ scale: 2, x: 200, y: 0 })
    expect(pinned({ scale: 4, x: -900, y: -900 }, BOX, PHOTO)).toEqual({ scale: 4, x: -600, y: -200 })
  })
})

describe('zoomedAbout', () => {
  it('keeps the point under the fingers where it is', () => {
    const point = { x: 100, y: 0 }
    const next = zoomedAbout(FIT, 3, point, BOX, PHOTO)

    expect(next.scale).toBe(3)
    // The point of the photo under the fingers before and after.
    expect((point.x - next.x) / next.scale).toBeCloseTo((point.x - FIT.x) / FIT.scale)
  })

  it('stays between fit and the largest', () => {
    expect(zoomedAbout(FIT, 0.5, { x: 0, y: 0 }, BOX, PHOTO).scale).toBe(1)
    expect(zoomedAbout(FIT, 9, { x: 0, y: 0 }, BOX, PHOTO).scale).toBe(4)
  })

  it('goes below fit as far as it is told, and stays in the middle', () => {
    expect(zoomedAbout(FIT, 0.7, { x: 100, y: 50 }, BOX, PHOTO, 0.5)).toEqual({ scale: 0.7, x: 0, y: 0 })
    expect(zoomedAbout(FIT, 0.2, { x: 100, y: 50 }, BOX, PHOTO, 0.5).scale).toBe(0.5)
  })

  it('brings no edge into the box, however far out the fingers are', () => {
    expect(zoomedAbout(FIT, 2, { x: 0, y: 400 }, BOX, PHOTO)).toEqual({ scale: 2, x: 0, y: 0 })
  })
})

it('doubles on a double tap, then goes back to fit from the largest', () => {
  const point = { x: 50, y: 20 }
  const once = doubleTapped(FIT, point, BOX, PHOTO)
  const twice = doubleTapped(once, point, BOX, PHOTO)

  expect([once.scale, twice.scale]).toEqual([2, 4])
  expect(doubleTapped(twice, point, BOX, PHOTO)).toEqual(FIT)
})

describe('inContent', () => {
  it('is the touch itself at fit', () => {
    expect(inContent(FIT, { x: 30, y: -40 })).toEqual({ x: 30, y: -40 })
  })

  it('counts back the move and the zoom', () => {
    expect(inContent({ scale: 2, x: 100, y: -50 }, { x: 30, y: -40 })).toEqual({ x: -35, y: 5 })
  })
})
