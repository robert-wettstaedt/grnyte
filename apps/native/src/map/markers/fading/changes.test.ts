import { SECTOR_ZOOMS } from '@grnyte/shared/map/markers/fade'
import { describe, expect, it } from 'vitest'
import type { Place } from '../places/places'
import { changesOf } from './changes'

const block = (id: number, count: number, room = 14): Place => ({
  at: [10, 50],
  count,
  grades: new Map(),
  id,
  key: `block-${id}`,
  kind: 'block',
  name: `Block ${id}`,
  room,
  text: String(count),
  zooms: { fullFrom: 14, previewFrom: 11 },
})
const sector: Place = {
  ...block(9, 5),
  hull: [
    [10, 50],
    [11, 50],
    [11, 51],
  ],
  key: 'area-9',
  kind: 'sector',
  room: undefined,
  zooms: SECTOR_ZOOMS,
}

const keys = (before: Place[], after: Place[], zoom: number) => {
  const { fresh, gone } = changesOf(before, after, 'light', zoom)
  return { fresh: [...fresh.keys()], gone: gone.map(({ key }) => key) }
}

describe('changesOf', () => {
  it('names what comes and what goes, and not what stays', () => {
    expect(keys([block(1, 3), block(2, 4)], [block(2, 4), block(3, 5)], 16)).toEqual({
      fresh: ['block-3'],
      gone: ['block-1'],
    })
  })

  it('fades a marker with another count from the old picture to the new one', () => {
    const { fresh, gone } = changesOf([block(1, 3)], [block(1, 2)], 'light', 16)
    expect([...fresh.values()]).toEqual(['block-light-2'])
    expect(gone.map(({ image }) => image)).toEqual(['block-light-3'])
  })

  it('leaves out what does not show at the zoom', () => {
    expect(keys([block(1, 3)], [], 10)).toEqual({ fresh: [], gone: [] })
    expect(keys([sector], [], 16)).toEqual({ fresh: [], gone: [] })
  })

  it('fades a crowded block as the dot it is', () => {
    expect(changesOf([block(1, 3, 18)], [], 'light', 16).gone.map(({ image }) => image)).toEqual(['dot-light'])
  })

  it('fades a dot into the marker it gets room for', () => {
    const { fresh, gone } = changesOf([block(1, 3, 18)], [block(1, 3)], 'light', 16)
    expect([[...fresh.values()], gone.map(({ image }) => image)]).toEqual([['block-light-3'], ['dot-light']])
  })

  it('names the outlines that come and go, seen at the zoom or not, and one of another shape or zoom as both', () => {
    const outlines = (before: Place[], after: Place[]) => {
      const { came, left } = changesOf(before, after, 'light', 16)
      return { came: [...came], left }
    }
    const wide: Place = { ...sector, hull: [...sector.hull!, [12, 50]] }
    expect(outlines([block(1, 3)], [block(1, 2), sector])).toEqual({ came: ['area-9'], left: [] })
    expect(outlines([sector], [])).toEqual({ came: [], left: [sector] })
    expect(outlines([sector], [wide])).toEqual({ came: ['area-9'], left: [sector] })
    const later: Place = { ...sector, zooms: { ...sector.zooms, fullFrom: sector.zooms.fullFrom + 1 } }
    expect(outlines([sector], [later])).toEqual({ came: ['area-9'], left: [sector] })
    expect(outlines([sector], [{ ...sector, count: 2, hull: [...sector.hull!] }])).toEqual({ came: [], left: [] })
  })

  describe('with a view', () => {
    const box: [number, number, number, number] = [9, 49, 10.5, 50.5]
    const away = (place: Place): Place => ({ ...place, at: [20, 50] })

    it('fades nothing out of view', () => {
      const { fresh, gone } = changesOf(
        [block(1, 3), away(block(2, 4))],
        [block(1, 2), away(block(2, 5))],
        'light',
        16,
        box,
      )
      expect([[...fresh.keys()], gone.map(({ key }) => key)]).toEqual([['block-1'], ['block-1']])
    })

    it('fades an outline that reaches into view, and none that lies outside', () => {
      const far: Place = { ...sector, hull: sector.hull!.map(([long, lat]) => [long + 10, lat]), key: 'area-8' }
      const { came } = changesOf([], [sector, far], 'light', 12, box)
      const { left } = changesOf([sector, far], [], 'light', 12, box)
      expect([[...came], left.map(({ key }) => key)]).toEqual([['area-9'], ['area-9']])
    })
  })
})
