import { fromMercator, resolutionAt } from '@grnyte/shared/geo/mercator'
import { createCamera } from '@grnyte/shared/map/camera'
import { SECTOR_ZOOMS } from '@grnyte/shared/map/markers/fade'
import { hullOf, type LonLat } from '@grnyte/shared/map/markers/hull'
import type { Box } from '@grnyte/shared/map/reveal'
import { describe, expect, it } from 'vitest'
import { createView } from '../../camera/view'
import type { Place } from '../places/places'
import { toNative, toShared } from './bands'
import { pointAt } from './names'
import { isOnScreen, selectionBoxes } from './selection'

const CENTRE: LonLat = [10, 50]
const SIZE: [number, number] = [400, 800]
/** A sheet over the lower half. */
const FREE: Box = [0, 0, 400, 400]
const look = { gap: 5, widthOf: () => 60 }

const off = (x: number, y: number, zoom: number): LonLat => {
  const [ox, oy] = pointAt(CENTRE, zoom)
  const metres = resolutionAt(zoom)
  return fromMercator([(ox + x) * metres, -(oy + y) * metres])
}

/** Where a tap on `place` takes a map at `zoom`, or nothing where it stays. */
function revealed(place: Place, zoom: number) {
  let move: undefined | { centre: LonLat; zoom: number }
  const view = createView({
    maxZoom: 23,
    move: (stop) => (move = { centre: stop.center, zoom: toShared(stop.zoom) }),
  })
  view.seen({ byHand: false, center: CENTRE, zoom: toNative(zoom) })
  const { boxAt, outlineAt } = selectionBoxes(place, { centre: CENTRE, size: SIZE, zoom }, look)
  createCamera(15).reveal(view, boxAt, FREE, [SIZE[0] / 2, SIZE[1] / 2], outlineAt)
  return move
}

const block = (at: LonLat): Place => ({
  at,
  count: 3,
  grades: new Map(),
  id: 1,
  key: 'block-1',
  kind: 'block',
  name: 'Block',
  room: 14,
  zooms: { fullFrom: 14 },
})

const sector = (metres: number): Place => ({
  ...block(off(0, -200, 13)),
  hull: hullOf([off(0, -200, 13)], metres),
  key: 'area-1',
  kind: 'sector',
  zooms: SECTOR_ZOOMS,
})

/** Where the place's centre lies on screen after the move. */
const after = (place: Place, move: { centre: LonLat; zoom: number }) => {
  const [x, y] = pointAt(place.at, move.zoom)
  const [cx, cy] = pointAt(move.centre, move.zoom)
  return [SIZE[0] / 2 + x - cx, SIZE[1] / 2 + y - cy]
}

describe('a tapped place', () => {
  it('leaves the map still for a marker the sheet will not cover', () => {
    expect(revealed(block(off(0, -200, 16)), 16)).toBeUndefined()
  })

  it('slides a covered marker clear of the sheet at the same zoom', () => {
    const low = block(off(50, 300, 16))
    const move = revealed(low, 16)!
    expect(move.zoom).toBe(16)
    const [x, y] = after(low, move)
    expect(x).toBeCloseTo(250, 0)
    // Its name ends at the sheet's edge.
    expect(y).toBeLessThan(400 - 18)
    expect(y).toBeGreaterThan(300)
  })

  it('zooms out by whole levels for an outline that does not fit, and never in', () => {
    const wide = revealed(sector(3000), 13)!
    expect(wide.zoom).toBeLessThan(13)
    expect(Number.isInteger(13 - wide.zoom)).toBe(true)
    expect(revealed(sector(100), 13)).toBeUndefined()
  })
})

describe('isOnScreen', () => {
  const view = { centre: CENTRE, size: SIZE, zoom: 16 }

  it('counts a marker under the sheet', () => expect(isOnScreen(block(off(0, 390, 16)), view)).toBe(true))

  it('leaves out one past an edge', () => {
    expect(isOnScreen(block(off(210, 0, 16)), view)).toBe(false)
    expect(isOnScreen(block(off(0, -410, 16)), view)).toBe(false)
  })
})
