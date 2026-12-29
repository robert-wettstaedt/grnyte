import { expect, it } from 'vitest'
import { groundOf } from './groundOf'

const held = { ground: 60, height: 60, id: 'a' }

it('is as high as a new last row', () => {
  expect(groundOf(held, { first: false, height: 160, id: 'b' }).ground).toBe(160)
})

it('is never higher than the row whose place the only one of a group takes', () => {
  expect(groundOf(held, { first: true, height: 160, id: 'b' }).ground).toBe(60)
  expect(groundOf({ ...held, height: 200 }, { first: true, height: 160, id: 'b' }).ground).toBe(160)
})

it('stays while its row opens, and never reaches past one that got lower', () => {
  expect(groundOf(held, { first: false, height: 200, id: 'a' })).toEqual({ ground: 60, height: 200, id: 'a' })
  expect(groundOf(held, { first: false, height: 40, id: 'a' }).ground).toBe(40)
})

it('gives the same object when nothing changed, so that nothing is drawn again', () => {
  expect(groundOf(held, { first: false, height: 60, id: 'a' })).toBe(held)
})
