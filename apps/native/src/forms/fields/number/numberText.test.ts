import { expect, test } from 'vitest'
import { leftWith, middleOf, numberOf, numberText, stepped, withUnit } from './numberText'

const percent = { max: 100, min: 0 }
const celsius = { max: 40, min: -10, step: 2 }

test('typed digits are the number', () => {
  expect(numberOf('62', percent)).toBe(62)
  expect(numberOf(' 0 ', percent)).toBe(0)
  expect(numberOf('-4', celsius)).toBe(-4)
})

test('comma and point are both the decimal sign', () => {
  expect(numberOf('0,75', { decimals: 2, max: 1, min: 0 })).toBe(0.75)
  expect(numberOf('0.75', { decimals: 2, max: 1, min: 0 })).toBe(0.75)
  expect(numberOf('0,756', { decimals: 2, max: 1, min: 0 })).toBe(0.76)
  expect(numberOf('7,6', percent)).toBe(8)
})

test('a number on its way is held within the range', () => {
  expect(numberOf('5', { max: 90, min: 10 })).toBe(10)
  expect(numberOf('500', percent)).toBe(100)
  expect(numberOf('-40', celsius)).toBe(-10)
})

test('a field that is left as it was keeps its number, even one the field would not take', () => {
  expect(leftWith('45', 45, celsius, 'de')).toBe(45)
  expect(leftWith('0,125', 0.125, { decimals: 2, max: 1, min: 0 }, 'de')).toBe(0.125)
  expect(leftWith('', undefined, celsius, 'de')).toBeUndefined()
})

test('a field that is left with other text takes its number', () => {
  expect(leftWith('99', 40, celsius, 'de')).toBe(40)
  expect(leftWith('46', 45, celsius, 'de')).toBe(40)
  expect(leftWith('-', 12, celsius, 'de')).toBeUndefined()
})

test('text that is no number is nothing', () => {
  for (const text of ['', ' ', '-', ',', '1,2,3', '1e2', '0x10', 'Infinity', 'warm']) {
    expect(numberOf(text, celsius)).toBeUndefined()
  }
})

test('the field shows its number as the language writes it, without grouping', () => {
  expect(numberText(0.75, 'de')).toBe('0,75')
  expect(numberText(0.75, 'en')).toBe('0.75')
  expect(numberText(1200, 'de')).toBe('1200')
  expect(numberText(-4, 'de')).toBe('-4')
  expect(numberText(undefined, 'de')).toBe('')
})

test('a step stops at both ends', () => {
  expect(stepped(12, 1, celsius)).toBe(14)
  expect(stepped(12, -1, celsius)).toBe(10)
  expect(stepped(39, 1, celsius)).toBe(40)
  expect(stepped(-10, -1, celsius)).toBe(-10)
})

test('an empty field starts at the middle of its range', () => {
  expect(middleOf(celsius)).toBe(16)
  expect(middleOf({ max: 100, min: 0, step: 5 })).toBe(50)
})

test('a number is read with its unit, and nothing without a number', () => {
  expect(withUnit({ unit: '°C', value: -4 })).toBe('-4\u00a0°C')
  expect(withUnit({ value: 0 })).toBe('0')
  expect(withUnit({ unit: '%', value: undefined })).toBe('')
})
