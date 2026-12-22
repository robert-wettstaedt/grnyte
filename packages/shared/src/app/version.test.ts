import { belowVersion } from '#app/version'
import { describe, expect, it } from 'vitest'

describe('belowVersion', () => {
  it.each([
    ['1.2.3', '1.2.3', false],
    ['0.9.9', '1.0.0', true],
    ['2.0.0', '1.9.9', false],
    ['1.1.9', '1.2.0', true],
    ['1.3.0', '1.2.9', false],
    ['1.2.2', '1.2.3', true],
    ['1.2.4', '1.2.3', false],
    ['1.9.0', '1.10.0', true],
    ['10.0.0', '9.0.0', false],
    ['1.0.10', '1.0.9', false],
  ])('%s against %s', (have, need, below) => {
    expect(belowVersion(have, need)).toBe(below)
  })

  it('counts a missing or unparseable version as below', () => {
    expect(belowVersion(null, '1.0.0')).toBe(true)
    expect(belowVersion('1.0', '0.0.1')).toBe(true)
    expect(belowVersion('v1.0.0', '0.0.1')).toBe(true)
    expect(belowVersion('1.0.0-beta', '0.0.1')).toBe(true)
  })

  it('holds nothing back when the needed version is unparseable', () => {
    expect(belowVersion('1.0.0', 'latest')).toBe(false)
  })
})
