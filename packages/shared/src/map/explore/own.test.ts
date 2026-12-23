import type { ParsedRouteFilter } from '#map/explore/filter'
import { ownRoutes } from '#map/explore/own'
import { describe, expect, it } from 'vitest'

// Route 1 sent, 2 attempted only, 3 attempted and then sent, 4 never tried.
const ascents = [
  { routeFk: 1, type: 'flash' },
  { routeFk: 2, type: 'attempt' },
  { routeFk: 3, type: 'attempt' },
  { routeFk: 3, type: 'send' },
]
const kept = (parsed: Partial<ParsedRouteFilter>, favourites: number[] = []) => {
  const keeps = ownRoutes({ ascentStatus: undefined, favoritesOnly: false, filter: {}, ...parsed }, ascents, favourites)
  return [1, 2, 3, 4].filter(keeps)
}

describe('ownRoutes', () => {
  it('keeps everything while neither filter is on', () => {
    expect(kept({}, [1])).toEqual([1, 2, 3, 4])
  })

  it('sorts routes by what the reader did on them', () => {
    expect(kept({ ascentStatus: 'done' })).toEqual([1, 3])
    expect(kept({ ascentStatus: 'todo' })).toEqual([2, 4])
    expect(kept({ ascentStatus: 'project' })).toEqual([2])
  })

  it('keeps favourites only, on top of the ascent status', () => {
    expect(kept({ favoritesOnly: true }, [3, 4])).toEqual([3, 4])
    expect(kept({ ascentStatus: 'todo', favoritesOnly: true }, [3, 4])).toEqual([4])
  })
})
