import { describe, expect, it } from 'vitest'
import { windowSize } from './windowSize'

describe('windowSize', () => {
  it.each([
    [599, 'compact'],
    [600, 'medium'],
    [839, 'medium'],
    [840, 'expanded'],
  ] as const)('%i dp wide is %s', (width, expected) => {
    expect(windowSize({ height: 800, width }).width).toBe(expected)
  })

  it.each([
    [479, 'compact'],
    [480, 'regular'],
  ] as const)('%i dp high is %s', (height, expected) => {
    expect(windowSize({ height, width: 400 }).height).toBe(expected)
  })
})
