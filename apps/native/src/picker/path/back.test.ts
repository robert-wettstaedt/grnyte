import { expect, test } from 'vitest'
import type { Crumb } from '../item'
import { backStep } from './back'

const REGION: Crumb = { id: null, kind: 'region', label: 'Nordwald' }
const AREA: Crumb = { id: 1, kind: 'area', label: 'Upper valley' }
const SECTOR: Crumb = { id: 4, kind: 'sector', label: 'Moss Wall' }

test('a search ends first, whatever the level', () => {
  expect(backStep('moss', [REGION, AREA])).toBe('search')
  expect(backStep(' ', [REGION])).toBe('search')
})

test('without a search it goes up one level', () => {
  expect(backStep('', [REGION, AREA, SECTOR])).toBe(AREA)
  expect(backStep('', [REGION, AREA])).toBe(REGION)
})

test("at the first level, and without levels, back is not the picker's", () => {
  expect(backStep('', [REGION])).toBeUndefined()
  expect(backStep('', undefined)).toBeUndefined()
})
