import { describe, expect, it } from 'vitest'
import { conflicts, resolved, stepAfterPick } from './fields'
import { mergeArgs, type MergeSide } from './sides'

describe('stepAfterPick', () => {
  it('skips the fields step when nothing differs', () => {
    expect(stepAfterPick([])).toBe('confirm')
  })

  it('asks when a field differs', () => {
    expect(stepAfterPick(['gradeFk'])).toBe('fields')
  })
})

const KEYS = ['description', 'gradeFk', 'name'] as const

describe('merge fields', () => {
  it('asks only where both sides hold different values', () => {
    expect(
      conflicts(
        { description: '', gradeFk: 11, name: 'Kante' },
        { description: 'Crimps', gradeFk: 12, name: 'Kante' },
        KEYS,
      ),
    ).toEqual(['gradeFk'])
  })

  it('fills what the survivor lacks and keeps the person’s choice over both', () => {
    expect(
      resolved(
        { description: null, gradeFk: 11, name: 'Kante' },
        { description: 'Crimps', gradeFk: 12, name: 'Linke' },
        KEYS,
        {
          gradeFk: 12,
        },
      ),
    ).toEqual({ description: 'Crimps', gradeFk: 12 })
  })

  it('treats whitespace as empty', () => {
    expect(
      resolved(
        { description: '  ', gradeFk: null, name: 'A' },
        { description: 'x', gradeFk: null, name: 'B' },
        KEYS,
        {},
      ),
    ).toEqual({
      description: 'x',
    })
  })
})

describe('mergeArgs', () => {
  const side = (uuid: string, fields: Record<string, unknown>) =>
    ({ crumbs: [], fields, id: 1, name: '', parentId: null, regionFk: 1, uuid }) satisfies MergeSide

  it('names the kept geolocation by side, and drops a device-made one from what it proves', () => {
    const survivor = side('keep', { description: null, geolocationFk: -81, name: 'Ufo' })
    const source = side('dupe', { description: null, geolocationFk: 812, name: 'Ufo' })

    expect(mergeArgs('blocks', source, survivor, { geolocationFk: 812 })).toEqual({
      sourceId: 'dupe',
      survivorId: 'keep',
      values: { geolocationFrom: 'source' },
      was: {},
    })
    expect(mergeArgs('blocks', source, survivor, { geolocationFk: -81 }).values).toEqual({
      geolocationFrom: 'survivor',
    })
  })

  it('names both rows by uuid and proves each survivor value the patch overwrites, never one it keeps', () => {
    const survivor = side('keep', { description: null, gradeFk: 11, name: 'Kante', rating: 2 })
    const source = side('dupe', { description: 'Crimps', gradeFk: 12, name: 'Kante', rating: null })

    expect(mergeArgs('routes', source, survivor, { gradeFk: 12 })).toEqual({
      sourceId: 'dupe',
      survivorId: 'keep',
      values: { gradeFk: 12 },
      was: { description: null, gradeFk: 11 },
    })
  })
})
