import { convertPathToPoints } from '@grnyte/shared/topo/path'
import { expect, test } from 'vitest'
import { cutOf } from './cut'

const WIDE = { height: 3000, width: 4000 }
const UPRIGHT = { height: 4000, width: 3000 }
const TILE = 48
const line = (path: string) => convertPathToPoints(path)

/** The part of the photo behind the tile, as fractions of the photo. */
function seen({ box, left, top }: ReturnType<typeof cutOf>) {
  const round = (value: number) => Math.round(value * 1000) / 1000 + 0
  return {
    bottom: round((TILE - top) / box.height),
    left: round(-left / box.width),
    right: round((TILE - left) / box.width),
    top: round(-top / box.height),
  }
}

test('without a line the middle of the photo shows, as much as fits a square', () => {
  expect(seen(cutOf(WIDE, [], TILE))).toEqual({ bottom: 1, left: 0.125, right: 0.875, top: 0 })
  expect(seen(cutOf(UPRIGHT, [], TILE))).toEqual({ bottom: 0.875, left: 0, right: 1, top: 0.125 })
})

test('the photo keeps its shape', () => {
  const { box } = cutOf(WIDE, line('M0.5,0.6 L0.5,0.4 Z'), TILE)
  expect(box.width / box.height).toBeCloseTo(4 / 3)
})

test('a short line shows no closer than the small picture is sharp, with the line in the middle', () => {
  // 0.6 of 3000 is 1800.
  expect(seen(cutOf(WIDE, line('M0.5,0.6 L0.5,0.4 Z'), TILE))).toEqual({
    bottom: 0.8,
    left: 0.275,
    right: 0.725,
    top: 0.2,
  })
})

test('a longer line has a quarter more room', () => {
  // The line is 2000 of the 4000, so 2500 show.
  expect(seen(cutOf(UPRIGHT, line('M0.5,0.75 L0.5,0.25 Z'), TILE))).toEqual({
    bottom: 0.813,
    left: 0.083,
    right: 0.917,
    top: 0.188,
  })
})

test.each([
  ['left', 'M0.02,0.6 L0.02,0.4 Z', { left: 0, right: 0.45 }],
  ['right', 'M0.98,0.6 L0.98,0.4 Z', { left: 0.55, right: 1 }],
  ['top', 'M0.5,0.2 L0.5,0 Z', { bottom: 0.6, top: 0 }],
  ['bottom', 'M0.5,1 L0.5,0.8 Z', { bottom: 1, top: 0.4 }],
])('a line at the %s edge shows whole, and nothing beside the photo', (_, path, edge) => {
  expect(seen(cutOf(WIDE, line(path), TILE))).toMatchObject(edge)
})

test('a line longer than the shorter side shows its middle', () => {
  expect(seen(cutOf(UPRIGHT, line('M0.5,1 L0.5,0.1 Z'), TILE))).toMatchObject({ bottom: 0.925, top: 0.175 })
  expect(seen(cutOf(WIDE, line('M0,0.5 L0.9,0.5 Z'), TILE))).toMatchObject({ left: 0.075, right: 0.825 })
})

test('points in pixels of the stored photo give the same cut as fractions', () => {
  expect(cutOf(WIDE, line('M400,1800 L400,1200 Z'), TILE)).toEqual(cutOf(WIDE, line('M0.1,0.6 L0.1,0.4 Z'), TILE))
})
