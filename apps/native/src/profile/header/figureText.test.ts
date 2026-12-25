import { expect, test } from 'vitest'
import { figureText } from './figureText'

test('a number is its text, one on its way is nothing, and one that cannot be known is a dash', () => {
  expect(figureText({ value: 0 }, String)).toBe('0')
  expect(figureText('arriving', String)).toBeUndefined()
  expect(figureText('unavailable', String)).toBe('—')
})

test('a grade waits for its label, but one that cannot be known does not', () => {
  const noGradesYet = () => undefined
  expect(figureText({ value: 12 }, noGradesYet)).toBeUndefined()
  expect(figureText('unavailable', noGradesYet)).toBe('—')
})
