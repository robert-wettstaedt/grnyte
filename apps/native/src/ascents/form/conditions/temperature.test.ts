import { temperatureField } from '@grnyte/shared/i18n/units'
import { expect, it } from 'vitest'
import { draftOr, shownIn, storedFrom } from './temperature'

const celsius = temperatureField('en', false)
const fahrenheit = temperatureField('en', true)

it('shows and stores Celsius as it is', () => {
  expect(shownIn(celsius, -4)).toBe(-4)
  expect(storedFrom(celsius, -4)).toBe(-4)
})

it('stores whole Celsius of what is typed in Fahrenheit, which can read a degree off', () => {
  expect(storedFrom(fahrenheit, 60)).toBe(16)
  expect(shownIn(fahrenheit, 16)).toBe(61)
})

it('has a zero without a sign', () => {
  expect(shownIn(fahrenheit, -18)).toBe(0)
  expect(storedFrom(fahrenheit, 32)).toBe(0)
})

it('keeps the number that was typed as long as it stands for the stored one', () => {
  expect(draftOr(fahrenheit, 16, 60)).toBe(60)
  expect(draftOr(fahrenheit, 4, 60)).toBe(39)
  expect(draftOr(fahrenheit, 16)).toBe(61)
  expect(draftOr(fahrenheit, null, 60)).toBeUndefined()
  expect(draftOr(fahrenheit, null)).toBeUndefined()
})
