import { describe, expect, test } from 'vitest'
import { corrected } from './kept'

describe('corrected', () => {
  test('goes to the new end when the old place is past it', () => {
    // Measured on a small iPhone that was turned at the largest text.
    expect(corrected({ end: 1835, from: 3578, to: 83, top: -44 })).toBe(1835)
  })

  test('goes to the top when only the kept place is above it', () => {
    expect(corrected({ end: 1835, from: -30, to: -82, top: -44 })).toBe(-44)
  })

  test('leaves a place that exists', () => {
    expect(corrected({ end: 1835, from: 900, to: 400, top: -44 })).toBeUndefined()
    expect(corrected({ end: 1835, from: 1835, to: -44, top: -44 })).toBeUndefined()
  })
})
