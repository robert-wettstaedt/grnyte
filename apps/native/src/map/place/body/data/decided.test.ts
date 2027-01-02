import { expect, it } from 'vitest'
import { decided } from './decided'

const wall = { key: 'block-1', value: 'Wall' }
const settled = { answered: true, synced: true }
const reading = { answered: false, synced: true }

it('shows what was read', () => {
  expect(decided('block-1', settled, 'Wall')).toBe('Wall')
  expect(decided('block-1', { ...settled, synced: false }, 'Wall')).toBe('Wall')
})

it('is gone only once the data has arrived and was read since', () => {
  expect(decided('block-1', settled, undefined)).toBeNull()
  expect(decided('block-1', { ...settled, synced: false }, undefined)).toBeUndefined()
  expect(decided('block-1', reading, undefined)).toBeUndefined()
})

it('keeps a place while it is read again or that failed, and never shows it for the next one', () => {
  expect(decided('block-1', reading, 'Wall', wall)).toBe('Wall')
  expect(decided('block-2', reading, 'Wall', wall)).toBeUndefined()
})

it('keeps a place whose row is on the device under another number, while the read by the old one finds nothing', () => {
  expect(decided('block-1', { ...settled, held: true }, undefined, wall)).toBe('Wall')
  expect(decided('block-1', { ...settled, held: true }, undefined)).toBeNull()
  expect(decided('block-2', { ...settled, held: true }, undefined, wall)).toBeNull()
})
