import { describe, expect, it } from 'vitest'
import { LAST_STEP, rowsAt } from './shown'

describe('rowsAt', () => {
  it('fills the window first', () => {
    // A row is 62 points high.
    expect(rowsAt(0, 851)).toBe(15)
    expect(rowsAt(0, 390)).toBe(7)
    expect(rowsAt(0, 1366)).toBe(23)
  })

  it('adds a few rows with each step', () => {
    expect(rowsAt(1, 851)).toBe(19)
    expect(rowsAt(4, 851)).toBe(31)
  })

  it('never shows more than 50', () => {
    expect(rowsAt(9, 1366)).toBe(50)
  })

  it('has all 50 at the last step, however high the window is', () => {
    expect(rowsAt(LAST_STEP, 200)).toBe(50)
    expect(rowsAt(LAST_STEP, 1366)).toBe(50)
  })
})
