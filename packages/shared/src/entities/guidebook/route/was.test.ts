import { routeEditWas, sameFirstAscensionists, sameTags } from '#entities/guidebook/route/was'
import { describe, expect, it } from 'vitest'

const seed = {
  blockId: '7',
  description: 'Sit start, then the arete.',
  firstAscensionists: [{ name: 'Ada', userFk: '1' }],
  firstAscentYear: '2019',
  gradeFk: '11',
  id: '42',
  name: 'Karma',
  rating: '3',
  tags: ['benchmark', 'defined'],
}

describe('routeEditWas', () => {
  it('names only the scalars that changed, with their seeded values', () => {
    expect(routeEditWas(seed, { ...seed, gradeFk: '12', name: 'Karma ' })).toEqual({ gradeFk: '11' })
  })

  it('sends a seeded list only when that list changed, in any order', () => {
    expect(routeEditWas(seed, { ...seed, tags: ['defined', 'benchmark'] })).toEqual({})
    expect(routeEditWas(seed, { ...seed, tags: ['benchmark'] })).toEqual({ tags: ['benchmark', 'defined'] })
  })

  it('compares first ascensionists by name, case ignored, as the server matches them', () => {
    expect(routeEditWas(seed, { ...seed, firstAscensionists: [{ name: 'ada', userFk: '1' }] })).toEqual({})
    expect(routeEditWas(seed, { ...seed, firstAscensionists: [] })).toEqual({
      firstAscensionists: [{ name: 'Ada', userFk: '1' }],
    })
  })

  it('names the climbers when one is swapped for another', () => {
    expect(routeEditWas(seed, { ...seed, firstAscensionists: [{ name: 'Bea', userFk: '' }] })).toEqual({
      firstAscensionists: [{ name: 'Ada', userFk: '1' }],
    })
  })
})

it('compares tags in any order', () => {
  expect(sameTags(['benchmark', 'defined'], ['defined', 'benchmark'])).toBe(true)
  expect(sameTags(['benchmark'], ['benchmark', 'defined'])).toBe(false)
})

it('compares first ascensionists by name alone, in any order', () => {
  expect(sameFirstAscensionists([{ name: 'Ada' }, { name: 'Bea' }], [{ name: 'bea' }, { name: 'ada' }])).toBe(true)
  expect(sameFirstAscensionists([{ name: 'Ada' }], [{ name: 'Bea' }])).toBe(false)
})
