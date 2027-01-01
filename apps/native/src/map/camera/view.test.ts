import { toMercator } from '@grnyte/shared/geo/mercator'
import { createCamera } from '@grnyte/shared/map/camera'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createView, type Stop } from './view'

const SIZE: [number, number] = [400, 800]
const metresAt = (zoom: number) => (2 * Math.PI * 6378137) / 256 / 2 ** zoom
const box = (width: number, height: number) => [-width / 2, -height / 2, width / 2, height / 2]

function setup(padding: [number, number, number, number] = [0, 0, 0, 0]) {
  const stops: Stop[] = []
  const view = createView({ maxZoom: 23, move: (stop) => stops.push(stop) })
  view.resize(SIZE, padding)
  return { stops, view }
}

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('fit', () => {
  it('fills the free part with the box, in the zoom MapLibre counts', () => {
    const { stops, view } = setup()
    // 400 points wide at zoom 10 of the shared rules is 9 of MapLibre's.
    view.fit(box(400 * metresAt(10), 100))
    expect(stops[0].zoom).toBeCloseTo(9)
    expect(stops[0].center[0]).toBeCloseTo(0)
    expect(stops[0].center[1]).toBeCloseTo(0)
  })

  it('takes the tighter of width and height', () => {
    const { view } = setup()
    view.fit(box(100, 800 * metresAt(12)))
    expect(view.getZoom()).toBeCloseTo(12)
  })

  it('stops at the largest zoom, its own or the map’s', () => {
    const { view } = setup()
    view.fit(box(0, 0), { maxZoom: 15 })
    expect(view.getZoom()).toBe(15)
    view.fit(box(0, 0))
    expect(view.getZoom()).toBe(23)
  })

  it('puts the box in the middle of what the padding leaves free', () => {
    const { view } = setup()
    view.fit(box(0, 0), { maxZoom: 10, padding: [0, 0, 200, 100] })
    // The free part's middle lies 50 to the right of the map's and 100 above it.
    const [x, y] = view.getCenter()!
    expect(x / metresAt(10)).toBeCloseTo(-50)
    expect(y / metresAt(10)).toBeCloseTo(-100)
  })

  it('keeps clear of what covers the map when the caller names no padding', () => {
    const { view } = setup([400, 0, 0, 0])
    view.fit(box(100, 400 * metresAt(12)))
    expect(view.getZoom()).toBeCloseTo(12)
  })
})

// A phone held sideways, with a sheet over half of it.
describe('where next to nothing stays free', () => {
  it('keeps the scale of the whole side, around the middle of what is free', () => {
    const { stops, view } = setup()
    view.fit(box(100, 800 * metresAt(12)), { padding: [350, 0, 430, 0] })
    expect(view.getZoom()).toBeCloseTo(12)
    // Free is 350 to 370, so the box's middle lies 40 points above the map's.
    expect(toMercator(stops[0].center)[1]).toBeCloseTo(-40 * metresAt(12))
  })
})

describe('the view it holds', () => {
  it('follows the map', () => {
    const { view } = setup()
    view.seen({ byHand: true, center: [11, 48], zoom: 9 })
    expect(view.getZoom()).toBe(10)
    const [x, y] = toMercator([11, 48])
    expect(view.getCenter()![0]).toBeCloseTo(x)
    expect(view.getCenter()![1]).toBeCloseTo(y)
    expect(view.getResolution()).toBeCloseTo(metresAt(10))
  })

  it('builds a second move on the first, whatever the map reports on its way', () => {
    const { stops, view } = setup()
    const camera = createCamera(15)
    view.seen({ byHand: false, center: [11, 48], zoom: 9 })
    camera.zoomBy(view, 1)
    view.seen({ byHand: false, center: [11, 48], zoom: 9.3 })
    camera.zoomBy(view, 1)
    expect(stops.map(({ zoom }) => zoom)).toEqual([10, 11])
  })

  it('gives way to a hand in the middle of a move', () => {
    const { view } = setup()
    view.fit(box(0, 0), { duration: 300, maxZoom: 15 })
    view.seen({ byHand: true, center: [11, 48], zoom: 9 })
    view.seen({ byHand: false, center: [11, 48], zoom: 9.5 })
    expect(view.getZoom()).toBe(10.5)
  })

  it('never goes past the last zoom', () => {
    const { stops, view } = setup()
    view.seen({ byHand: false, center: [11, 48], zoom: 21.5 })
    createCamera(15).zoomBy(view, 1)
    expect(stops[0].zoom).toBe(22)
  })

  it('has a first view for a map that is not there yet', () => {
    const { view } = setup()
    expect(view.first()).toBeUndefined()
    createCamera(15).fitContent(view, [[48, 11]])
    expect(view.first()!.zoom).toBe(14)
    expect(view.first()!.center[0]).toBeCloseTo(11)
    expect(view.first()!.center[1]).toBeCloseTo(48)
  })
})

it('is framing until the move’s duration has passed', () => {
  const { view } = setup()
  const camera = createCamera(15)
  const focus = { center: [48, 11] as [number, number], minZoom: 16, padding: [0, 0, 0, 0] as [0, 0, 0, 0] }
  camera.applyFocus(view, focus, null)
  vi.advanceTimersByTime(299)
  expect(camera.isFraming).toBe(true)
  vi.advanceTimersByTime(1)
  expect(camera.isFraming).toBe(false)
})

describe('before the map has a view', () => {
  it('starts on a bare centre and zoom too, and is not stuck framing', () => {
    const { view } = setup()
    const camera = createCamera(15)
    const start = { key: 'start', kind: 'reader' } as const
    camera.claim(start)
    camera.applyFocus(view, { center: [57, 14], zoom: 13 }, start)
    expect(view.first()!.zoom).toBeCloseTo(12)
    expect(view.first()!.center[0]).toBeCloseTo(14)
    expect(view.first()!.center[1]).toBeCloseTo(57)
    vi.advanceTimersByTime(300)
    expect(camera.isFraming).toBe(false)
    // The blocks can arrive after it: a map one picks on would lose its spot.
    expect(camera.fitContent(view, [[50, 10]])).toBe(false)
  })

  it('ends a move it cannot make', () => {
    const { stops, view } = setup()
    const done = vi.fn()
    view.animate({ zoom: 12 }, done)
    expect(stops).toEqual([])
    expect(done).toHaveBeenCalledWith(false)
  })
})

describe('sight', () => {
  /** Metres from the middle to each edge of what the map shows: west, south, east, north. */
  const edges = ({ box }: { box?: number[] }) =>
    box && [...toMercator([box[0], box[1]]), ...toMercator([box[2], box[3]])].map((edge) => edge / metresAt(10))

  it('is the screen around the centre with a margin of 100 points, once the map is framed', () => {
    const { view } = setup()
    expect(view.sight()).toEqual({ box: undefined, zoom: undefined })
    view.seen({ byHand: false, center: [0, 0], zoom: 9 })
    expect(view.sight().zoom).toBe(10)
    expect(edges(view.sight())!.map(Math.round)).toEqual([-300, -500, 300, 500])
  })

  it('has no box while a move of its own runs: where the map looks is only known at its end', () => {
    const { view } = setup()
    view.animate({ center: [0, 0], duration: 300, zoom: 10 }, () => undefined)
    expect(view.sight()).toEqual({ box: undefined, zoom: 10 })
    vi.advanceTimersByTime(300)
    expect(view.sight().box).toBeDefined()
  })

  it('has one again as soon as a hand takes the map', () => {
    const { view } = setup()
    view.animate({ center: [0, 0], duration: 300, zoom: 10 }, () => undefined)
    view.seen({ byHand: true, center: [0, 0], zoom: 9 })
    expect(view.sight().box).toBeDefined()
  })

  it('has none before the map has a size', () => {
    const view = createView({ maxZoom: 23, move: () => undefined })
    view.seen({ byHand: false, center: [0, 0], zoom: 9 })
    expect(view.sight()).toEqual({ box: undefined, zoom: 10 })
  })
})
