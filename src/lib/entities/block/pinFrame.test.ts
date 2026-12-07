import { expect, it } from 'vitest'
import { pinFrame } from './pinFrame'

it('keeps one pin centred at street zoom', () => {
  expect(pinFrame({ lat: 49.1, long: 11.5 })).toMatchObject({ offset: [0, 0], zoom: 15 })
})

it('puts a pin to the north-east up and right of the other, both within the preview', () => {
  // About 110 m apart each way at 49° N: at zoom 15 one pixel is about 3.1 m, so each pin sits about 17 px from the centre.
  const { offset, otherOffset, zoom } = pinFrame({ lat: 49.1, long: 11.5 }, { lat: 49.101, long: 11.5015 })

  expect(zoom).toBe(15)
  expect(otherOffset![0]).toBeCloseTo(17.5, 0)
  // Both tips sit 24 px below the middle, leaving room above for the north pin's tag.
  expect(otherOffset![1]).toBeCloseTo(-17.8 + 24, 0)
  expect(offset[0]).toBe(-otherOffset![0])
  expect(offset[1]).toBeCloseTo(17.8 + 24, 0)
})

it('zooms out until two pins far apart both fit', () => {
  const { otherOffset, zoom } = pinFrame({ lat: 49.1, long: 11.5 }, { lat: 49.2, long: 11.6 })

  expect(zoom).toBeLessThan(15)
  expect(Math.max(...otherOffset!.map(Math.abs))).toBeLessThanOrEqual(60)
})

it.each([
  ['north and south', { lat: 49.2, long: 11.5 }],
  ['a few metres apart', { lat: 49.10002, long: 11.5 }],
  ['east and west', { lat: 49.1, long: 11.7 }],
])('keeps both pins and the north tag inside the 144 px preview: %s', (_, other) => {
  const { offset, otherOffset } = pinFrame({ lat: 49.1, long: 11.5 }, other)
  const tips = [offset[1], otherOffset![1]].map((y) => 72 + y)

  expect(Math.min(...tips)).toBeGreaterThanOrEqual(47)
  expect(Math.max(...tips)).toBeLessThanOrEqual(144)
})
