import { mergeArgs, nameBeside, type MergeSide } from '#entities/guidebook/merge/sides'
import { describe, expect, it } from 'vitest'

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

describe('nameBeside', () => {
  const side = (name: string, ...crumbs: string[]) =>
    ({ crumbs, fields: {}, id: 1, name, parentId: null, regionFk: 1, uuid: '' }) satisfies MergeSide

  it('adds the place only to equal names in different places', () => {
    expect(nameBeside(side('Kante', 'Tal', 'West'), side('Kante', 'Tal', 'Ost'))).toBe('Kante (West)')
    expect(nameBeside(side('Kante', 'West'), side('Kante', 'West'))).toBe('Kante')
    expect(nameBeside(side('Kante', 'West'), side('Riss', 'Ost'))).toBe('Kante')
    expect(nameBeside(side('Kante'), side('Kante', 'Ost'))).toBe('Kante')
    expect(nameBeside(side('Kante', 'West'), null)).toBe('Kante')
  })
})
