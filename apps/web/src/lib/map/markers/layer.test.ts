import VectorLayer from 'ol/layer/Vector.js'
/** When the marker picture is painted, and where it sits in between. Painting itself is looked at, not tested. */
import type { FrameState } from 'ol/Map.js'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MarkerPicture } from './layer'

const COST = 20
let now = 0
let paints = 0
let part: VectorLayer
let picture: MarkerPicture

/** A frame of a 400px square map, its centre `x` pixels to the right of the start at zoom resolution 1. */
const frame = ({ height = 400, interacting = false, resolution = 1, x = 0, zoom = 12 } = {}): FrameState => {
  const half = 200 * resolution
  return {
    extent: [x - half, (-height / 2) * resolution, x + half, (height / 2) * resolution],
    pixelRatio: 1,
    size: [400, height],
    viewHints: [0, interacting ? 1 : 0],
    viewState: { center: [x, 0], resolution, rotation: 0, zoom },
  } as unknown as FrameState
}
const drag = (x: number) => picture.render(frame({ interacting: true, x }))
const pinch = (resolution: number) => picture.render(frame({ interacting: true, resolution }))
const later = (ms: number) => (now += ms)

beforeEach(() => {
  now = 1000
  paints = 0
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  part = new VectorLayer()
  part.render = () => {
    paints++
    now += COST
    return document.createElement('div')
  }
  part.renderDeferred = () => {}
  picture = new MarkerPicture([part])
  picture.render(frame())
  later(1000)
  paints = 0
})

describe('MarkerPicture', () => {
  it('moves with a drag without painting', () => {
    expect(drag(60).style.transform).toBe('translate(-60px, 0px) scale(1)')
    expect(paints).toBe(0)
  })

  it('paints before a drag shows a part that was never painted', () => {
    expect(drag(150).style.transform).toBe('translate(0px, 0px) scale(1)')
    expect(paints).toBe(1)
  })

  it('paints anew when the map changes its size, or everything would sit beside its place', () => {
    picture.render(frame({ height: 360 }))
    expect(paints).toBe(1)
    picture.render(frame({ height: 360 }))
    expect(paints).toBe(1)
  })

  it('stretches during a pinch, and paints again only once the last painting has paid off', () => {
    pinch(0.9)
    expect(paints).toBe(1)
    later(COST)
    expect(pinch(0.8).style.transform).toBe('translate(0px, 0px) scale(1.125)')
    expect(paints).toBe(1)
    later(COST * 40)
    expect(pinch(0.8).style.transform).toBe('translate(0px, 0px) scale(1)')
    expect(paints).toBe(2)
  })

  it('paints again sooner the further it is stretched, before lines look thick', () => {
    pinch(0.9)
    later(COST * 11)
    pinch(0.8)
    expect(paints).toBe(1)
    pinch(0.45)
    expect(paints).toBe(2)
  })

  it('asks for another frame while a painting is due, so the last step is never left stretched', () => {
    pinch(0.9)
    const waiting = frame({ resolution: 0.8 })
    picture.render(waiting)
    expect(waiting.animate).toBe(true)
    later(COST * 40)
    const settled = frame({ resolution: 0.8 })
    picture.render(settled)
    expect(paints).toBe(2)
    expect(settled.animate).toBeUndefined()
  })

  it('paints a change at once, but not in the middle of a drag', () => {
    part.changed()
    drag(1)
    expect(paints).toBe(0)
    picture.render(frame({ x: 1 }))
    expect(paints).toBe(1)
  })

  it('leaves out a part that does not show at this zoom', () => {
    part.setMinZoom(14)
    part.changed()
    picture.render(frame())
    expect(paints).toBe(0)
  })

  describe('that follows the zoom', () => {
    let placed = 0

    beforeEach(() => {
      placed = 0
      part.getRenderer()!.renderFrame = () => {
        placed++
        return document.createElement('div')
      }
      picture = new MarkerPicture([part], { follows: true })
      picture.render(frame())
      later(1000)
      paints = 0
    })

    it('puts everything in its new place at its own size on every step of a pinch, without painting anew', () => {
      expect(pinch(0.8).style.transform).toBe('translate(0px, 0px) scale(1)')
      expect(pinch(0.7).style.transform).toBe('translate(0px, 0px) scale(1)')
      expect([paints, placed]).toEqual([0, 2])
    })

    it('paints anew when a pinch shows a part that was never painted', () => {
      pinch(1.2)
      expect([paints, placed]).toEqual([0, 1])
      pinch(3)
      expect([paints, placed]).toEqual([1, 1])
    })

    it('paints anew only where the zoom changes how something looks, and soon', () => {
      const zoomTo = (zoom: number) => picture.render(frame({ interacting: true, resolution: 2 ** (12 - zoom), zoom }))
      zoomTo(12.3)
      zoomTo(12.6)
      expect(paints).toBe(0)
      zoomTo(12.9)
      expect(paints).toBe(1)
      later(COST * 4)
      zoomTo(12.95)
      expect(paints).toBe(2)
    })

    it('only moves during a drag', () => {
      expect(drag(60).style.transform).toBe('translate(-60px, 0px) scale(1)')
      expect([paints, placed]).toEqual([0, 0])
    })
  })
})
