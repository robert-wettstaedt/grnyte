import {
  canMove,
  claimKey,
  contentExtent,
  createCamera,
  nextOwner,
  type CameraOwner,
  type CameraView,
} from '#map/camera'
import type { Box } from '#map/reveal'
import { describe, expect, it } from 'vitest'

/** Records every move and hands back each callback, so a test chooses when an animation ends. That
 *  timing is the point: only a move this module did not make spends the zoom floor. */
const recorder = (zoom = 10) => {
  const moves: { done?: (complete: boolean) => void; kind: 'animate' | 'fit'; options?: unknown; target?: unknown }[] =
    []
  const view: CameraView = {
    animate(options, done) {
      moves.push({ done, kind: 'animate', options })
    },
    fit(extent, options) {
      moves.push({ done: options?.callback, kind: 'fit', options, target: extent })
    },
    getCenter: () => [1000, 2000],
    getResolution: () => 10,
    getZoom: () => zoom,
  }
  return { moves, view }
}

const BLOCK = { key: 'blocks/79#0', kind: 'entity' } as const
const MUNICH: [number, number] = [48.1372, 11.5756]

describe('canMove', () => {
  it('lets an entity move only its own camera', () => {
    expect(canMove({ key: 'blocks/79#0', kind: 'entity' }, BLOCK)).toBe(true)
    expect(canMove({ key: 'blocks/80#0', kind: 'entity' }, BLOCK)).toBe(false)
    expect(canMove({ kind: 'reader' }, BLOCK)).toBe(false)
  })

  it('lets the content fit move only an unowned camera', () => {
    expect(canMove({ kind: 'none' }, { kind: 'content' })).toBe(true)
    expect(canMove({ kind: 'reader' }, { kind: 'content' })).toBe(false)
    expect(canMove({ kind: 'location' }, { kind: 'content' })).toBe(false)
  })

  it('matches location and reader on kind alone', () => {
    expect(canMove({ kind: 'location' }, { kind: 'location' })).toBe(true)
    expect(canMove({ kind: 'reader' }, { kind: 'reader' })).toBe(true)
    expect(canMove({ kind: 'none' }, { kind: 'location' })).toBe(false)
  })
})

describe('nextOwner', () => {
  it('never lets the content fit take an owned camera', () => {
    expect(nextOwner({ kind: 'reader' }, { kind: 'content' })).toEqual({ kind: 'reader' })
    expect(nextOwner({ kind: 'none' }, { kind: 'content' })).toEqual({ kind: 'content' })
  })

  it('hands the camera to any other claim', () => {
    expect(nextOwner({ kind: 'location' }, { kind: 'reader' })).toEqual({ kind: 'reader' })
    expect(nextOwner({ kind: 'reader' }, BLOCK)).toEqual(BLOCK)
  })
})

describe('claimKey', () => {
  it('has no key for an unclaimed screen', () => {
    expect(claimKey(null)).toBeUndefined()
    expect(claimKey(undefined)).toBeUndefined()
    expect(claimKey({ key: 'blocks/79#0', kind: 'entity' })).toBe('entity:blocks/79#0')
  })
})

describe('contentExtent', () => {
  it('has nothing to frame with no points', () => {
    expect(contentExtent([])).toBeNull()
  })

  it('drops a block on another continent rather than zooming out to hold both', () => {
    const near: [number, number][] = [
      [48.1, 11.5],
      [48.2, 11.6],
      [48.3, 11.7],
    ]
    const withOutlier = contentExtent([...near, [-33.9, 151.2]])
    expect(withOutlier).toEqual(contentExtent(near))
  })

  it('keeps a single point, which is always its own median', () => {
    const one = contentExtent([MUNICH])
    expect(one).not.toBeNull()
    expect(one![0]).toBe(one![2])
  })
})

describe('camera ownership', () => {
  it('frames the region while nothing owns the camera, and claims it', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder()
    expect(camera.fitContent(view, [MUNICH])).toBe(true)
    expect(moves).toHaveLength(1)
    expect(camera.owner).toEqual({ kind: 'content' })
  })

  it('does not reframe the region once the reader has panned', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder()
    camera.fitContent(view, [MUNICH])
    camera.readerMoved()
    expect(camera.fitContent(view, [MUNICH])).toBe(false)
    expect(moves).toHaveLength(1)
  })

  // The reported bug. A pan before any block arrived used to strand the map at zoom 4.
  it('still paints the region when the reader panned over an empty map', () => {
    const camera = createCamera(14)
    const { view } = recorder()
    camera.readerMoved()
    expect(camera.fitContent(view, [MUNICH])).toBe(true)
  })

  it('refuses a framing whose entity no longer owns the camera', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder()
    camera.claim(BLOCK)
    camera.readerMoved()
    expect(camera.applyFocus(view, { center: MUNICH, zoom: 16 }, BLOCK)).toBe(false)
    expect(moves).toHaveLength(0)
  })

  // The headline defect. The block's row arrives seconds later and must not take a camera the
  // reader pointed at themselves.
  it('holds a located camera against an entity framing that arrives late', () => {
    const camera = createCamera(14)
    const { view } = recorder()
    camera.locatePressed(view, [0, 0])
    expect(camera.applyFocus(view, { center: MUNICH, zoom: 16 }, BLOCK)).toBe(false)
  })

  it('lets the same entity reframe when it is asked again', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder()
    camera.claim(BLOCK)
    expect(camera.applyFocus(view, { center: MUNICH, zoom: 16 }, BLOCK)).toBe(true)
    // Same focus and same claim, so this is deduped.
    expect(camera.applyFocus(view, { center: MUNICH, zoom: 16 }, BLOCK)).toBe(false)
    // A Show press bumps the key, so the claim is fresh and must move again.
    camera.claim({ key: 'blocks/79#1', kind: 'entity' })
    expect(camera.applyFocus(view, { center: MUNICH, zoom: 16 }, BLOCK)).toBe(false)
    expect(camera.applyFocus(view, { center: MUNICH, zoom: 16 }, { key: 'blocks/79#1', kind: 'entity' })).toBe(true)
    expect(moves).toHaveLength(2)
  })

  it('does not release ownership when the route carries no entity', () => {
    const camera = createCamera(14)
    camera.claim(BLOCK)
    camera.claim(null)
    expect(camera.owner).toEqual(BLOCK)
  })

  it('reports following only while location owns the camera', () => {
    const camera = createCamera(14)
    const { view } = recorder()
    expect(camera.isFollowingLocation).toBe(false)
    camera.locatePressed(view, null)
    expect(camera.isFollowingLocation).toBe(true)
    camera.readerMoved()
    expect(camera.isFollowingLocation).toBe(false)
  })

  it('hands the camera to the reader when tracking ends over a view worth keeping', () => {
    const camera = createCamera(14)
    const { view } = recorder()
    camera.fitContent(view, [MUNICH])
    camera.locatePressed(view, [0, 0])
    camera.followEnded()
    expect(camera.owner).toEqual({ kind: 'reader' })
  })

  it('releases to nobody when tracking ends before anything framed, so the map is not stranded', () => {
    const camera = createCamera(14)
    const { view } = recorder()
    camera.locatePressed(view, null)
    camera.followEnded()
    expect(camera.owner).toEqual({ kind: 'none' })
  })
})

describe('the zoom floor', () => {
  it('rides on the first fix when locate is pressed before one arrives', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder(4)
    camera.locatePressed(view, null)
    expect(moves).toHaveLength(0)
    camera.followFix(view, [0, 0])
    expect(moves[0].options).toMatchObject({ zoom: 14 })
  })

  // Pressing locate with a fix already in hand animates straight there, which is a different call
  // from the one the tests above drive through `followFix`.
  it('applies to a locate press that has a fix in hand', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder(18)
    camera.locatePressed(view, [123, 456])
    expect(moves[0].options).toMatchObject({ center: [123, 456], zoom: 18 })
  })

  it('moves a locate press in when it has a fix in hand over a wide view', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder(4)
    camera.locatePressed(view, [123, 456])
    expect(moves[0].options).toMatchObject({ center: [123, 456], zoom: 14 })
  })

  it('is spent once, so a second fix does not zoom again', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder(4)
    camera.locatePressed(view, null)
    camera.followFix(view, [0, 0])
    moves[0].done?.(true)
    camera.followFix(view, [1, 1])
    expect(moves[1].options).not.toHaveProperty('zoom')
  })

  it('never reduces a scale the reader is already looking at', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder(18)
    camera.locatePressed(view, null)
    camera.followFix(view, [0, 0])
    expect(moves[0].options).toMatchObject({ zoom: 18 })
  })

  // Why `getInteracting()` is unusable here: this module's own fits emit resolution changes too.
  it('survives our own animation, and is spent by a scale the reader chose', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder(4)
    camera.locatePressed(view, null)
    camera.fitContent(view, [MUNICH])
    // The fit holds the count until OpenLayers releases it, a timeout later. Only after that is a
    // resolution change the reader's.
    camera.resolutionChanged()
    expect(camera.isFraming).toBe(true)
    moves[0].done?.(true)
    camera.resolutionChanged()
    camera.followFix(view, [0, 0])
    expect(moves[1].options).not.toHaveProperty('zoom')
  })

  it('is not spent by a resolution change inside a move we started', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder(4)
    camera.locatePressed(view, null)
    camera.applyFocus(view, { center: MUNICH, zoom: 16 }, null)
    camera.resolutionChanged()
    expect(camera.isFraming).toBe(true)
    moves[0].done?.(true)
    camera.followFix(view, [0, 0])
    expect(moves[1].options).toMatchObject({ zoom: 14 })
  })

  // A floor armed by a fixless press belongs to that press. Locating again with a fix in hand takes
  // the camera back without re-arming, which is what makes the clearing observable.
  it('is dropped when anything else takes the camera in between', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder(4)
    camera.locatePressed(view, null)
    camera.claim(BLOCK)
    camera.locatePressed(view, [0, 0])
    camera.followFix(view, [1, 1])
    expect(moves[1].options).not.toHaveProperty('zoom')
  })

  it('survives to the next fix when nothing took the camera in between', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder(4)
    camera.locatePressed(view, null)
    camera.locatePressed(view, [0, 0])
    camera.followFix(view, [1, 1])
    expect(moves[1].options).toMatchObject({ zoom: 14 })
  })
})

describe('a framing that states a floor', () => {
  it('moves in from a wider view', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder(10)
    camera.applyFocus(view, { center: MUNICH, minZoom: 16 }, null)
    expect(moves[0].options).toMatchObject({ zoom: 16 })
  })

  // The reported defect: this used to pull a reader working at street level back out to 16.
  it('keeps a scale the reader is already closer than', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder(18)
    camera.applyFocus(view, { center: MUNICH, minZoom: 16 }, null)
    expect(moves[0].options).toMatchObject({ zoom: 18 })
  })

  // With padding the point is framed by a fit, so the floor has to reach `maxZoom` too.
  it('keeps that scale when the detail surface covers part of the map', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder(18)
    camera.applyFocus(view, { center: MUNICH, minZoom: 16, padding: [60, 60, 400, 60] }, null)
    expect(moves[0].kind).toBe('fit')
    expect(moves[0].options).toMatchObject({ maxZoom: 18 })
  })

  it('is a different framing from the same point at another floor', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder(10)
    camera.applyFocus(view, { center: MUNICH, minZoom: 16 }, null)
    camera.applyFocus(view, { center: MUNICH, minZoom: 18 }, null)
    expect(moves).toHaveLength(2)
  })

  // The history restore. Its scale is one the reader established, so it is restored whole, including
  // downwards.
  it('is not what a framing carrying an exact scale does', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder(18)
    camera.applyFocus(view, { center: MUNICH, zoom: 12 }, null)
    expect(moves[0].options).toMatchObject({ zoom: 12 })
  })

  // An area is framed on the extent of its blocks, and a floor there would refuse to show the area.
  it('is ignored by an extent framing', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder(18)
    camera.applyFocus(view, { extent: [48.1, 11.5, 48.3, 11.7], minZoom: 16 }, null)
    expect(moves[0].options).toMatchObject({ maxZoom: 14 })
  })
})

describe('revealing a tapped marker', () => {
  // A 400 by 800 map at 10 metres a pixel, whose lower half a sheet will cover.
  const free: Box = [0, 0, 400, 400]
  const middle: [number, number] = [200, 400]
  const visible: Box = [100, 100, 140, 140]
  const covered: Box = [100, 600, 140, 640]
  const large: Box = [0, 0, 100, 900]
  /** A box that halves with every level out, as an outline without markers would. */
  const scaled = (box: Box) => (out: number) =>
    box.map((edge, i) => middle[i % 2] + (edge - middle[i % 2]) / 2 ** out) as Box

  it('keeps the camera still when nothing will cover it', () => {
    const { moves, view } = recorder()
    expect(createCamera(14).reveal(view, scaled(visible), free, middle)).toBe(false)
    expect(moves).toEqual([])
  })

  it('slides a covered marker into the free part at the same zoom', () => {
    const { moves, view } = recorder(15)
    expect(createCamera(14).reveal(view, scaled(covered), free, middle)).toBe(true)
    // Up by 240 pixels, so the middle of the map moves 2400 metres south.
    expect(moves).toMatchObject([{ kind: 'animate', options: { center: [1000, -400], zoom: 15 } }])
  })

  it('zooms out by whole levels for an outline that does not fit, and slides for that level', () => {
    const { moves, view } = recorder(15)
    createCamera(14).reveal(view, scaled(large), free, middle, scaled(large))
    // 900 into 400 needs 1.2 levels, so 2: 225 pixels from 300 to 525, then up by 125 at 40 metres a pixel.
    expect(moves).toMatchObject([{ options: { center: [1000, 2000 - 125 * 40], zoom: 13 } }])
  })

  it.each([30, 0, -5])('never zooms out into a free part only %i pixels high', (height) => {
    const { moves, view } = recorder(15)
    createCamera(14).reveal(
      view,
      scaled([100, 200, 140, 320]),
      [0, 12, 400, 12 + height],
      middle,
      scaled([100, 200, 140, 320]),
    )
    const { center, zoom } = moves[0].options as { center: number[]; zoom: number }
    expect(zoom).toBe(15)
    // Its top goes to about the top of the free part, 188 pixels up.
    expect(Math.abs(center[1] - (2000 - 1880))).toBeLessThanOrEqual(50)
  })

  it('zooms out further for an outline that keeps a padding in pixels', () => {
    const { moves, view } = recorder(15)
    const padded = (out: number): Box => [180, 400 - 740 / 2 ** out - 25, 220, 400 + 25]
    createCamera(14).reveal(view, padded, free, middle, padded)
    // 420 high at one level out, too much for 400, although half of today's 790 would fit.
    expect(moves).toMatchObject([{ options: { zoom: 13 } }])
  })

  it('zooms out for the outline alone, and leaves out what of the name does not fit then', () => {
    const { moves, view } = recorder(15)
    const outline = scaled([100, 0, 300, 700])
    const withName = (out: number): Box => {
      const [left, top, right, bottom] = outline(out)
      return [left, top, right, bottom + 60]
    }
    createCamera(14).reveal(view, withName, free, middle, outline)
    // At one level out the outline is 350 high and runs from 200, so its top moves to the top of the free part.
    expect(moves).toMatchObject([{ options: { center: [1000, 2000 - 200 * 20], zoom: 14 } }])
  })

  it('stops zooming out where that no longer helps, as for a name wider than the free part', () => {
    const { moves, view } = recorder(15)
    const wide = (): Box => [-50, 100, 450, 140]
    createCamera(14).reveal(view, wide, free, middle, wide)
    expect(moves.every(({ options }) => (options as { zoom: number }).zoom === 15)).toBe(true)
  })

  it('never zooms out for a block, even where the free part is too short for it', () => {
    const { moves, view } = recorder(15)
    createCamera(14).reveal(view, scaled([100, 600, 140, 1100]), free, middle)
    expect(moves).toMatchObject([{ options: { center: [1000, -4000], zoom: 15 } }])
  })

  it('takes the camera from a followed location, whether or not it moves', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder()
    camera.locatePressed(view, null)
    camera.reveal(view, scaled(visible), free, middle)
    expect(camera.followFix(view, [0, 0])).toBe(false)
    expect(moves).toEqual([])
  })

  it('counts as its own framing until it ends', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder()
    camera.reveal(view, scaled(covered), free, middle)
    expect(camera.isFraming).toBe(true)
    moves[0].done?.(true)
    expect(camera.isFraming).toBe(false)
  })
})

describe('the zoom buttons', () => {
  it('step from wherever the reader is, in both directions', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder(9)
    camera.zoomBy(view, 1)
    camera.zoomBy(view, -1)
    expect(moves[0].options).toMatchObject({ zoom: 10 })
    expect(moves[1].options).toMatchObject({ zoom: 8 })
  })

  it("spend the floor, because the scale is the reader's choice", () => {
    const camera = createCamera(14)
    const { moves, view } = recorder(4)
    camera.locatePressed(view, null)
    camera.zoomBy(view, 1)
    camera.followFix(view, [0, 0])
    expect(moves[1].options).not.toHaveProperty('zoom')
  })

  // A press that frames nothing is not a view worth handing back, or ending a follow releases to
  // the reader instead of to nobody.
  it('do not count as a framing', () => {
    const camera = createCamera(14)
    const { view } = recorder(9)
    camera.locatePressed(view, null)
    camera.zoomBy(view, 1)
    camera.followEnded()
    expect(camera.owner).toEqual({ kind: 'none' })
  })
})

describe('the framing count', () => {
  // The content fit releases only through OpenLayers' callback. A second, synchronous release would
  // read as finished once this fit has a duration, and the animation would spend the zoom floor.
  it('is held by the content fit until OpenLayers releases it', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder()
    camera.fitContent(view, [MUNICH])
    expect(camera.isFraming).toBe(true)
    moves[0].done?.(true)
    expect(camera.isFraming).toBe(false)
  })

  it('returns to zero when a move completes', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder()
    camera.applyFocus(view, { center: MUNICH, zoom: 16 }, null)
    expect(camera.isFraming).toBe(true)
    moves[0].done?.(true)
    expect(camera.isFraming).toBe(false)
  })

  it('cannot be released twice by one move', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder()
    camera.applyFocus(view, { center: MUNICH, zoom: 16 }, null)
    moves[0].done?.(true)
    moves[0].done?.(true)
    expect(camera.isFraming).toBe(false)
    // A negative count would leave this unable to spend the floor for good.
    camera.applyFocus(view, { center: [1, 2], zoom: 16 }, null)
    expect(camera.isFraming).toBe(true)
  })

  it('does not leak on a focus that carries nothing to frame', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder()
    expect(camera.applyFocus(view, {}, null)).toBe(false)
    expect(moves).toHaveLength(0)
    expect(camera.isFraming).toBe(false)
  })
})

describe('projection', () => {
  it('reads a focus centre as latitude first', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder()
    camera.applyFocus(view, { center: MUNICH, zoom: 16 }, null)
    const center = (moves[0].options as { center: number[] }).center
    // Munich is north and east, so both are positive and x is the smaller one. A flipped pair puts
    // y at about 5.4m and x at about 6.1m.
    expect(center[0]).toBeGreaterThan(0)
    expect(center[1]).toBeGreaterThan(center[0])
  })

  it('reads a focus extent as [minLat, minLng, maxLat, maxLng]', () => {
    const camera = createCamera(14)
    const { moves, view } = recorder()
    camera.applyFocus(view, { extent: [48.1, 11.5, 48.3, 11.7] }, null)
    const [minX, minY, maxX, maxY] = moves[0].target as number[]
    expect(maxX).toBeGreaterThan(minX)
    expect(maxY).toBeGreaterThan(minY)
    // Longitude spans 0.2 degrees and latitude 0.2 degrees, but a degree of latitude is longer here.
    expect(maxY - minY).toBeGreaterThan(maxX - minX)
  })
})

describe('onOwnerChange', () => {
  it('reports each new owner, and nothing when a move starts or ends', () => {
    const owners: CameraOwner[] = []
    const camera = createCamera(14, (owner) => owners.push(owner))
    const { moves, view } = recorder()

    camera.applyFocus(view, { center: MUNICH, zoom: 16 }, null)
    moves[0].done?.(true)
    expect(owners).toEqual([])

    camera.readerMoved()
    camera.locatePressed(view, null)
    expect(owners).toEqual([{ kind: 'reader' }, { kind: 'location' }])
  })
})
