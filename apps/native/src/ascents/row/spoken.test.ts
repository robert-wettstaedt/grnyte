import { expect, it } from 'vitest'
import type { Ascent } from '../ascent'
import { ASCENT_TYPES, TYPE_ORDER } from '../types'
import { climberName, conditionsOf, dayOf, spokenRow } from './spoken'

const NOW = Date.UTC(2026, 11, 24, 15)
const ASCENT: Ascent = {
  climber: 'anna',
  createdAt: undefined,
  createdBy: 7,
  dateTime: Date.UTC(2026, 11, 22),
  files: [],
  gradeFk: 12,
  humidity: 45,
  id: 1,
  notes: '**Heel** hook, like !routes:12!',
  pending: false,
  rating: 2,
  regionFk: 1,
  temperature: 8,
  type: 'flash',
  uuid: 'a',
}

it('says the row in the order it is drawn, without the note, whose signs nobody should hear', () => {
  expect(spokenRow(ASCENT, '6B', NOW, false)).toBe('anna, Flashed, 2 days ago, 6B, 2 of 3 stars, 8°C · 45%')
})

it('leaves out what the climber did not give, and says that a row waits', () => {
  const bare = { ...ASCENT, dateTime: undefined, humidity: undefined, notes: '', pending: true, rating: undefined }
  expect(spokenRow({ ...bare, temperature: undefined }, undefined, NOW, false)).toBe('anna, Flashed, Not uploaded yet')
})

it('names a former member as someone, and nobody before the name arrives', () => {
  expect(climberName({ climber: null })).toBe('Someone')
  expect(climberName({ climber: undefined })).toBeUndefined()
})

it('writes an older day as a date, and the conditions in the reader’s units', () => {
  expect(dayOf({ dateTime: Date.UTC(2026, 10, 28) }, NOW)).toBe('Nov 28')
  expect(conditionsOf({ humidity: undefined, temperature: 8 }, true)).toBe('46°F')
  expect(conditionsOf({ humidity: undefined, temperature: undefined }, false)).toBeUndefined()
})

it('says how each type of ascent went', () => {
  const words = TYPE_ORDER.map((type) => ASCENT_TYPES[type].went())
  expect(words).toEqual(['Flashed', 'Redpointed', 'Tried', 'Repeated'])
})
