import { expect, test } from 'vitest'
import { startDay } from './day'

const now = new Date(2026, 11, 24, 23, 30)

test('a date starts at today where the phone is, or at the last day that can be picked', () => {
  expect(startDay(undefined, now)).toBe('2026-12-24')
  expect(startDay('2026-12-31', now)).toBe('2026-12-24')
  expect(startDay('2026-12-20', now)).toBe('2026-12-20')
})
