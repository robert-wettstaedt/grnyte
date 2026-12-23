import { filterParameters } from '#map/explore/parameters'
import { ROUTE_MAP_SQL } from '#powersync/sql'
import { describe, expect, it } from 'vitest'

describe('filterParameters', () => {
  it('gives one parameter per placeholder of the route query', () => {
    const placeholders = new Set(ROUTE_MAP_SQL.match(/\?\d+/g))
    expect(filterParameters({})).toHaveLength(placeholders.size)
  })

  it('is null for whatever is off, an empty list included', () => {
    expect(filterParameters({ firstAscensionists: [], hasTopo: false, tags: [] })).toEqual(Array(9).fill(null))
  })

  it('puts each choice where the query reads it', () => {
    const filter = {
      firstAscensionists: [3, 4],
      hasBeta: true,
      hasTopo: true,
      maxGrade: 9,
      minGrade: 5,
      minRating: 2,
      tags: ['roof'],
    }
    expect(filterParameters(filter, { areaToken: '^7$', regionFk: 1 })).toEqual([
      1,
      '^7$',
      5,
      9,
      2,
      '["roof"]',
      '[3,4]',
      1,
      1,
    ])
  })
})
