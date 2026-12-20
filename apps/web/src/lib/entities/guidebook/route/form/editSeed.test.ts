/** What a route form seeds and what its save says it replaces (`was`). */
import { describe, expect, it } from 'vitest'
import { toDisplayName } from '../../../ref/displayName'
import type { RouteDetail } from '../model/dto'
import { routeEditSeed, routeEditWas } from './editSeed'

function detail(overrides: Partial<RouteDetail> = {}): RouteDetail {
  return {
    blockFk: 7,
    createdAt: undefined,
    createdBy: 1,
    description: 'Sit start, then the arete.',
    firstAscents: [{ name: 'Ada', userFk: 1 }],
    firstAscentYear: 2019,
    gradeFk: 11,
    id: 42,
    name: toDisplayName('Karma'),
    pending: false,
    rating: 3,
    rawGradeFk: 11,
    rawName: 'Karma',
    rawRating: 3,
    regionFk: 2,
    tags: ['benchmark', 'defined'],
    uuid: 'route-42',
    ...overrides,
  }
}

describe('routeEditSeed', () => {
  it('names a route made offline by its uuid, which still names it once it uploads', () => {
    expect(routeEditSeed(detail({ id: -77, uuid: 'route-77' })).id).toBe('route-77')
  })

  it('seeds the stored name, not the display fallback, so a nameless route stays nameless', () => {
    expect(routeEditSeed(detail({ name: toDisplayName(''), rawName: '' })).name).toBe('')
  })

  it('seeds the description as stored', () => {
    expect(routeEditSeed(detail({ description: 'Traverse in from the left.' })).description).toBe(
      'Traverse in from the left.',
    )
  })

  it('posts an absent first ascent year as empty', () => {
    expect(routeEditSeed(detail({ firstAscentYear: undefined })).firstAscentYear).toBe('')
  })

  it('seeds an unrated route as no rating, so a first rating is no conflict', () => {
    const seed = routeEditSeed(detail({ rawRating: 0 }))
    expect(routeEditWas(seed, { ...seed, rating: '2' })).toEqual({ rating: '' })
  })

  it('keeps a year that is present', () => {
    expect(routeEditSeed(detail({ firstAscentYear: 1998 })).firstAscentYear).toBe('1998')
  })

  it('sends the block and route ids as strings, which is what the form inputs hold', () => {
    expect(routeEditSeed(detail({ blockFk: 3, id: 99 }))).toMatchObject({ blockId: '3', id: '99' })
  })
})

describe('routeEditWas', () => {
  const seed = routeEditSeed(detail())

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
})
