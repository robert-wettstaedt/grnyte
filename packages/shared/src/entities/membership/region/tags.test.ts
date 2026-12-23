import { allTags, DEFAULT_TAGS, readTags } from '#entities/membership/region/tags'
import { describe, expect, it } from 'vitest'

describe('readTags', () => {
  it('gives a region without a list of its own the defaults, as a copy', () => {
    const { exact, tags } = readTags(undefined)
    expect({ exact, tags }).toEqual({ exact: true, tags: DEFAULT_TAGS })
    expect(tags).not.toBe(DEFAULT_TAGS)
  })

  it('drops an unusable entry and keeps the others', () => {
    expect(readTags(['high', 4, 'SD'])).toEqual({ exact: false, tags: ['high', 'SD'] })
  })

  it('makes nothing up for a list it cannot read', () => {
    expect(readTags('high')).toEqual({ exact: false, tags: [] })
    expect(readTags(null)).toEqual({ exact: false, tags: [] })
  })
})

describe('allTags', () => {
  it('unions the regions, sorted, with a word two of them share appearing once', () => {
    expect(
      allTags([
        ['high', 'SD'],
        ['SD', 'dyno'],
      ]),
    ).toEqual(['SD', 'dyno', 'high'])
    expect(allTags([])).toEqual([])
  })
})
