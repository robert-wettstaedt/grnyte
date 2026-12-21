import { ENTITY_FOCUS_ZOOM } from '@grnyte/shared/map/tiers'
import { describe, expect, it } from 'vitest'
import {
  backTo,
  cameraTarget,
  entityOf,
  followTap,
  selectedMarker,
  type OpenOnMap,
  type TargetBlock,
  type TargetInput,
} from './cameraTarget'

const PADDING: [number, number, number, number] = [60, 60, 400, 60]

const block = (id: number, areaIds: number[], geo?: [number, number]): TargetBlock => ({
  areas: areaIds.map((areaId) => ({ id: areaId })),
  geolocation: geo == null ? null : { lat: geo[0], long: geo[1] },
  id,
})

const input = (over: Partial<TargetInput>): TargetInput => ({
  blocks: [],
  id: 1,
  padding: PADDING,
  parkingLocations: [],
  routeId: '',
  showOnMapRequest: 0,
  ...over,
})

describe('entityOf', () => {
  it('names each entity that has a detail route', () => {
    expect(entityOf('/(app)/(shell)/(explore)/(map)/parking/[id]')).toBe('parking')
    expect(entityOf('/(app)/(shell)/(explore)/(map)/blocks/[id]')).toBe('blocks')
    expect(entityOf('/(app)/(shell)/(explore)/(map)/areas/[id]')).toBe('areas')
  })

  it('keeps naming the entity on its nested routes', () => {
    expect(entityOf('/(app)/(shell)/(explore)/(map)/areas/[id]/routes')).toBe('areas')
    expect(entityOf('/(app)/(shell)/(explore)/(map)/blocks/[id]/topos')).toBe('blocks')
  })

  // The trap this module exists for. A fourth detail route must claim nothing, instead of falling
  // through to `areas` and framing a real area under the new route's id.
  it('names nothing for a route it has not been taught', () => {
    expect(entityOf('/(app)/(shell)/(explore)/(map)/routes/[id]')).toBeNull()
    expect(entityOf('/(app)/(shell)/(explore)/(map)')).toBeNull()
    expect(entityOf('')).toBeNull()
  })
})

describe('cameraTarget', () => {
  it('wants nothing of the camera with no entity open', () => {
    expect(cameraTarget(input({ routeId: '/(app)/(shell)/(explore)/(map)' }))).toBeNull()
  })

  it('wants nothing when the route carries no usable id', () => {
    expect(cameraTarget(input({ id: Number.NaN, routeId: 'blocks/[id]' }))).toBeNull()
  })

  // The invariant two separate derivations could not hold. A claim without a framing is normal. A
  // framing without a claim is not, and the two must never name different entities.
  it('claims even when the row it will frame has not synced', () => {
    const target = cameraTarget(input({ id: 79, routeId: 'blocks/[id]' }))
    expect(target?.claim).toEqual({ key: 'blocks/79#0', kind: 'entity' })
    expect(target?.focus).toBeNull()
  })

  it('keys the claim on the entity, so its own nested routes do not re-frame', () => {
    const detail = cameraTarget(input({ id: 5, routeId: 'areas/[id]' }))
    const nested = cameraTarget(input({ id: 5, routeId: 'areas/[id]/routes' }))
    expect(nested?.claim).toEqual(detail?.claim)
  })

  it('makes a Show press a fresh claim', () => {
    const first = cameraTarget(input({ id: 79, routeId: 'blocks/[id]', showOnMapRequest: 0 }))
    const again = cameraTarget(input({ id: 79, routeId: 'blocks/[id]', showOnMapRequest: 1 }))
    expect(again?.claim).not.toEqual(first?.claim)
  })

  it('frames a block on its own pin', () => {
    const target = cameraTarget(input({ blocks: [block(79, [5], [48.1, 11.5])], id: 79, routeId: 'blocks/[id]' }))
    expect(target?.focus).toEqual({ center: [48.1, 11.5], minZoom: ENTITY_FOCUS_ZOOM, padding: PADDING })
  })

  it('frames parking on its own pin', () => {
    const target = cameraTarget(
      input({
        id: 3,
        parkingLocations: [{ id: 3, lat: 48.4, long: 2.6 } as never],
        routeId: 'parking/[id]',
      }),
    )
    expect(target?.focus).toEqual({ center: [48.4, 2.6], minZoom: ENTITY_FOCUS_ZOOM, padding: PADDING })
  })

  it('frames an area on the blocks beneath it, wherever in its subtree they sit', () => {
    const target = cameraTarget(
      input({
        blocks: [block(1, [5], [48.1, 11.5]), block(2, [9, 5], [48.3, 11.9]), block(3, [7], [1, 1])],
        id: 5,
        routeId: 'areas/[id]',
      }),
    )
    // No `minZoom`: an area is framed on its blocks, and a floor would refuse to show them all.
    expect(target?.focus).toEqual({ extent: [48.1, 11.5, 48.3, 11.9], padding: PADDING })
  })

  it('frames nothing for an area whose blocks have no pins', () => {
    const target = cameraTarget(input({ blocks: [block(1, [5])], id: 5, routeId: 'areas/[id]' }))
    expect(target?.focus).toBeNull()
    // Still claims, so a late pin does not let something else take the camera first.
    expect(target?.claim).not.toBeNull()
  })

  it('ignores an unlocated block when framing its area', () => {
    const target = cameraTarget(
      input({ blocks: [block(1, [5], [48.1, 11.5]), block(2, [5])], id: 5, routeId: 'areas/[id]' }),
    )
    expect(target?.focus).toEqual({ extent: [48.1, 11.5, 48.1, 11.5], padding: PADDING })
  })
})

describe('selectedMarker', () => {
  it('names the open area, block or parking spot, one at a time', () => {
    expect(selectedMarker('/(app)/(shell)/(explore)/(map)/areas/[id]', 5)).toEqual({ selectedAreaId: 5 })
    expect(selectedMarker('/(app)/(shell)/(explore)/(map)/areas/[id]/routes', 5)).toEqual({ selectedAreaId: 5 })
    expect(selectedMarker('/(app)/(shell)/(explore)/(map)/blocks/[id]', 79)).toEqual({ selectedBlockId: 79 })
    expect(selectedMarker('/(app)/(shell)/(explore)/(map)/parking/[id]', 3)).toEqual({ selectedParkingId: 3 })
  })

  it('names nothing without an open entity or a usable id', () => {
    expect(selectedMarker('/(app)/(shell)/(explore)/(map)/explore', 5)).toEqual({})
    expect(selectedMarker('/(app)/(shell)/(explore)/(map)/blocks/[id]', Number.NaN)).toEqual({})
  })
})

describe('followTap', () => {
  const tap = { entity: 'blocks', id: 79, request: 0 } as const
  const open = (over: Partial<OpenOnMap> = {}): OpenOnMap => ({
    entity: 'blocks',
    id: 79,
    param: '79',
    request: 0,
    ...over,
  })

  it('keeps the tap while the tapped entity is open, so the route does not frame it again', () => {
    expect(followTap(tap, open())).not.toBeNull()
  })

  it('drops the tap for anything else, so a list or link still frames', () => {
    expect(followTap(tap, open({ id: 80, param: '80' }))).toBeNull()
    expect(followTap(tap, open({ entity: 'areas' }))).toBeNull()
    expect(followTap(tap, open({ entity: null, id: Number.NaN }))).toBeNull()
  })

  it('drops the tap on "Show on map", which frames', () => {
    expect(followTap(tap, open({ request: 1 }))).toBeNull()
  })

  it('follows a row that uploads while it is open, from its device id over its uuid to its own id', () => {
    const steps = [
      open({ id: -5, param: '-5' }),
      open({ id: Number.NaN, param: 'uuid' }),
      open({ id: -5, param: 'uuid' }),
      open({ id: 4711, param: 'uuid' }),
      open({ id: 4711, param: '4711' }),
    ]
    const last = steps.reduce<ReturnType<typeof followTap>>((kept, now) => kept && followTap(kept, now), {
      ...tap,
      id: -5,
    })
    expect(last).not.toBeNull()
    expect(last && followTap(last, open({ id: 80, param: '80' }))).toBeNull()
  })
})

describe('backTo', () => {
  const map = '/(app)/(shell)/(explore)/(map)'

  it('keeps the map where it is on the way back from a detail over it', () => {
    expect(backTo('popstate', `${map}/blocks/[id]`)).toBe('keep')
    expect(backTo('popstate', `${map}/areas/[id]/routes`)).toBe('keep')
  })

  it('restores the saved view from any other screen, also from a form about a block or area', () => {
    expect(backTo('popstate', '/(app)/(shell)/feed')).toBe('restore')
    expect(backTo('popstate', '/(app)/areas/[id]/blocks/add')).toBe('restore')
    expect(backTo('popstate', `${map}/search`)).toBe('restore')
    expect(backTo('popstate', undefined)).toBe('restore')
  })

  it('does neither when the reader goes forward', () => {
    expect(backTo('link', `${map}/blocks/[id]`)).toBeNull()
    expect(backTo('goto', undefined)).toBeNull()
  })
})
