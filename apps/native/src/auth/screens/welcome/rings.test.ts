import init, { type CanvasKit, type RuntimeEffect } from 'canvaskit-wasm'
import { beforeAll, describe, expect, it } from 'vitest'
import { RING_COLORS } from '../../../theme/brandArt'
import { contrast } from '../../../theme/contrast'
import { IOS_ROLES } from '../../../theme/roles'
import { LAYOUTS } from './fixture'
import { logoSize } from './place'
import { RINGS, ringUniforms, type Touch } from './rings'
import { knock, NO_KNOCKS } from './rock/knocks'
import { WAVE } from './timeline'

type Layout = (typeof LAYOUTS)[keyof typeof LAYOUTS]
type Uniforms = ReturnType<typeof ringUniforms>

let kit: CanvasKit
let effect: RuntimeEffect
let names: (keyof Uniforms)[]
const errors: string[] = []

beforeAll(async () => {
  kit = await init()
  effect = kit.RuntimeEffect.Make(RINGS, (error) => errors.push(error))!
  names = Array.from({ length: effect?.getUniformCount() ?? 0 }, (_, index) => effect.getUniformName(index) as never)
})

const rgba = (hex: string) => Array.from(kit.parseColorString(hex))

const UNTOUCHED: Touch = { knocks: NO_KNOCKS, rock: { x: 0, y: 0 } }

/** The uniforms of a layout at a time. */
function at(time: number, layout: Layout, scheme: 'dark' | 'light' = 'dark', scroll = 0, touch: Partial<Touch> = {}) {
  const { bright, high, low } = RING_COLORS[scheme]
  return ringUniforms(
    time,
    { ...layout, scroll, size: logoSize(layout.window) },
    { bright: rgba(bright), high: rgba(high), low: rgba(low) },
    { ...UNTOUCHED, ...touch },
  )
}

// A picture holds the middle pixel of every block of three by three: drawing in Node takes 2 µs a pixel.
const EVERY = 3

/** How far a pixel's colour is from a colour of the theme, each channel from 0 to 1. */
function apart(pixels: Uint8Array, at: number, hex: string) {
  return Math.hypot(
    ...rgba(hex)
      .slice(0, 3)
      .map((channel, index) => pixels[at + index] / 255 - channel),
  )
}

/** The window's `rows` as the shader draws them over `ground`: four bytes a pixel, not premultiplied. */
function draw(uniforms: Uniforms, layout: Layout, rows = [0, layout.window.height], ground = '#00000000') {
  const top = Math.floor(rows[0])
  const [width, height] = [layout.window.width, Math.ceil(rows[1]) - top].map((side) => Math.ceil(side / EVERY))
  const surface = kit.MakeSurface(width, height)!
  const canvas = surface.getCanvas()
  canvas.clear(kit.parseColorString(ground))
  canvas.scale(1 / EVERY, 1 / EVERY)
  canvas.translate(0, -top)
  const paint = new kit.Paint()
  const shader = effect.makeShader(names.flatMap((name) => uniforms[name]))
  paint.setShader(shader)
  canvas.drawPaint(paint)
  surface.flush()
  const image = surface.makeImageSnapshot()
  const pixels = image.readPixels(0, 0, {
    alphaType: kit.AlphaType.Unpremul,
    colorSpace: kit.ColorSpace.SRGB,
    colorType: kit.ColorType.RGBA_8888,
    height,
    width,
  }) as Uint8Array
  for (const used of [image, paint, shader, surface]) used.delete()
  return { pixels, top, width }
}

/** Every pixel of a picture: where its four bytes start, and how far it is from a point of the window. */
function* pixelsOf({ pixels, top, width }: ReturnType<typeof draw>, [x, y]: number[]) {
  for (let at = 0; at < pixels.length; at += 4) {
    const [column, row] = [(at / 4) % width, Math.floor(at / 4 / width)]
    yield { at, far: Math.hypot((column + 0.5) * EVERY - x, top + (row + 0.5) * EVERY - y) }
  }
}

/** How far the nearest and the farthest pixel that `counts` are from the logo's middle, and how many count. */
function spread(picture: ReturnType<typeof draw>, summit: number[], counts: (at: number) => boolean) {
  let [nearest, farthest, count] = [Infinity, 0, 0]
  for (const { at, far } of pixelsOf(picture, summit)) {
    if (!counts(at)) continue
    count++
    nearest = Math.min(nearest, far)
    farthest = Math.max(farthest, far)
  }
  return { count, farthest, nearest }
}

it('compiles', () => {
  expect(errors).toEqual([])
  expect(effect).not.toBeNull()
})

it('gets exactly the uniforms it declares', () => {
  const uniforms = at(1, LAYOUTS.phone)
  expect(Object.keys(uniforms).sort()).toEqual([...names].sort())
  const declared = names.map((_, index) => effect.getUniform(index).columns * effect.getUniform(index).rows)
  expect(names.map((name) => [uniforms[name]].flat().length)).toEqual(declared)
})

it('draws rings around the logo of a resting page', () => {
  const { pixels } = draw(at(12, LAYOUTS.phone), LAYOUTS.phone)
  let drawn = 0
  for (let index = 3; index < pixels.length; index += 4) if (pixels[index] > 0) drawn++
  expect(drawn).toBeGreaterThan(pixels.length / 4 / 50)
})

it('measures the ground in widths of the window, in 440 dp at most, and smaller by as much as the logo is', () => {
  expect(at(1, LAYOUTS.phone).unit).toBe(402)
  expect(at(1, LAYOUTS.android).unit).toBe(392.7)
  expect(at(1, LAYOUTS.tablet).unit).toBe(440)
  // A phone on its side: 440 for its window, times the small logo's 76 of 132.
  expect(at(1, LAYOUTS.side).unit).toBeCloseTo(253.33, 2)
})

it("keeps the innermost ring's middle under the logo, upright and on a phone on its side", () => {
  const [low, high] = [rgba(RING_COLORS.dark.low), rgba(RING_COLORS.dark.high)]
  const way = [0, 1, 2].map((channel) => high[channel] - low[channel])
  const whole = way.reduce((sum, part) => sum + part * part, 0)
  /** How far a ring's colour is on the way from the foot's to the summit's: a higher ring is further. */
  const height = (pixels: Uint8Array, pixel: number) =>
    way.reduce((sum, part, channel) => sum + (pixels[pixel + channel] / 255 - low[channel]) * part, 0) / whole
  for (const layout of [LAYOUTS.phone, LAYOUTS.side]) {
    const half = logoSize(layout.window) / 2
    // Seven minutes of the waves' drift, without the fade, so that the rings below the logo count as well.
    for (let time = 13.5; time < 420; time += 25) {
      const uniforms = { ...at(time, layout), fade: [1e6, 2e6] }
      const [x, y] = uniforms.summit
      const { pixels, top, width } = draw(uniforms, layout, [y - uniforms.unit / 2, y + uniforms.unit / 2])
      const rings: number[] = []
      for (let pixel = 0; pixel < pixels.length; pixel += 4) if (pixels[pixel + 3] >= 96) rings.push(pixel)
      const highest = Math.max(...rings.map((pixel) => height(pixels, pixel)))
      // Two rings are 0.076 apart on that way, so this is the innermost ring alone.
      const innermost = rings.filter((pixel) => height(pixels, pixel) > highest - 0.03)
      const across = innermost.map((pixel) => (((pixel / 4) % width) + 0.5) * EVERY - x)
      const down = innermost.map((pixel) => top + (Math.floor(pixel / 4 / width) + 0.5) * EVERY - y)
      const middle = [across, down].map((offsets) => (Math.min(...offsets) + Math.max(...offsets)) / 2)
      expect(Math.max(...middle.map(Math.abs)), `at ${time} s`).toBeLessThan(half)
    }
  }
})

it('stands around the logo, and moves with the page when it scrolls', () => {
  expect(at(1, LAYOUTS.phone)).toMatchObject({ fade: [247.5, 645], summit: [201, 313.5] })
  expect(at(1, LAYOUTS.phone, 'dark', 100)).toMatchObject({ fade: [147.5, 545], summit: [201, 213.5] })
  // The small logo of a phone on its side.
  expect(at(1, LAYOUTS.side).summit).toEqual([437, 62.5])
})

it('lets its two waves drift slowly, with phases that stay small however long the page is open', () => {
  const [first, second] = at(10, LAYOUTS.phone).drift
  expect(first).toBeCloseTo(3.5, 9)
  expect(second).toBeCloseTo(2.7, 9)
  for (const phase of at(1e6, LAYOUTS.phone).drift) expect(phase).toBeLessThan(2 * Math.PI)
})

it("goes from violet at the foot to the rock's colour near the summit", () => {
  const uniforms = at(12, LAYOUTS.phone)
  // The rows above the logo, where nothing has faded yet.
  const picture = draw(uniforms, LAYOUTS.phone, [0, 247])
  const rock = ({ at: pixel }: { at: number }) =>
    apart(picture.pixels, pixel, RING_COLORS.dark.high) < apart(picture.pixels, pixel, RING_COLORS.dark.low)
  const rings = [...pixelsOf(picture, uniforms.summit)].filter(({ at: pixel }) => picture.pixels[pixel + 3] >= 32)
  const [near, foot] = [rings.filter(({ far }) => far <= 100), rings.filter(({ far }) => far >= 300)]
  expect(near.length).toBeGreaterThanOrEqual(10)
  expect(foot.length).toBeGreaterThanOrEqual(10)
  expect(near.every(rock)).toBe(true)
  expect(foot.some(rock)).toBe(false)
})

describe('the wave', () => {
  it('shows nothing until the logo has landed', () => {
    for (const time of [-1, 0, 0.2, WAVE]) {
      const picture = draw(at(time, LAYOUTS.phone), LAYOUTS.phone)
      expect(spread(picture, [0, 0], (pixel) => picture.pixels[pixel + 3] > 0).count).toBe(0)
    }
  })

  it('shows rings only inside its front while it runs', () => {
    const uniforms = at(WAVE + 0.3, LAYOUTS.phone)
    const picture = draw(uniforms, LAYOUTS.phone)
    const drawn = spread(picture, uniforms.summit, (pixel) => picture.pixels[pixel + 3] > 0)
    // A quarter of the way through, the front is 0.5 units out: half the window's width, well inside the window.
    expect(uniforms.fronts[0]).toBeCloseTo(0.5, 1)
    expect(drawn.count).toBeGreaterThan(1000)
    expect(drawn.farthest).toBeLessThanOrEqual(uniforms.fronts[0] * uniforms.unit)
    expect(drawn.farthest).toBeGreaterThan((uniforms.fronts[0] - 0.18) * uniforms.unit)
  })

  it('draws its bright lines only in the band behind the front', () => {
    const uniforms = at(WAVE + 0.5, LAYOUTS.phone)
    expect(uniforms.wakes[0]).toBeCloseTo(0.83, 2)
    const [lit, plain] = [draw(uniforms, LAYOUTS.phone), draw({ ...uniforms, wakes: [0, 0, 0, 0] }, LAYOUTS.phone)]
    const changed = spread(lit, uniforms.summit, (pixel) =>
      [0, 1, 2, 3].some((channel) => lit.pixels[pixel + channel] !== plain.pixels[pixel + channel]),
    )
    expect(changed.count).toBeGreaterThan(200)
    expect(changed.farthest).toBeLessThanOrEqual(uniforms.fronts[0] * uniforms.unit)
    expect(changed.nearest).toBeGreaterThanOrEqual((uniforms.fronts[0] - 0.38) * uniforms.unit)
  })

  it('draws its bright lines in the bright colour', () => {
    // On the light ground the bright colour is far from both colours of the rings.
    const uniforms = at(WAVE + 0.5, LAYOUTS.phone, 'light')
    const { pixels } = draw(uniforms, LAYOUTS.phone)
    let strongest = 3
    for (let pixel = 3; pixel < pixels.length; pixel += 4) if (pixels[pixel] > pixels[strongest]) strongest = pixel
    // Where a bright line is at its strongest, it covers four fifths of what is under it.
    expect(pixels[strongest]).toBeGreaterThan(200)
    expect(apart(pixels, strongest - 3, RING_COLORS.light.bright)).toBeLessThan(0.1)
  })
})

const drawn = (picture: ReturnType<typeof draw>) => spread(picture, [0, 0], (pixel) => picture.pixels[pixel + 3] > 0)

describe('the fade', () => {
  it.each([
    ['phone', 645],
    ['tablet', 820.4],
  ] as const)('ends at the block, or 2.2 logo heights below the logo where that comes first: %s', (name, end) => {
    const layout = LAYOUTS[name]
    const uniforms = at(12, layout)
    expect(uniforms.fade[1]).toBeCloseTo(end, 6)
    expect(drawn(draw(uniforms, layout, [end, layout.window.height])).count).toBe(0)
    expect(drawn(draw(uniforms, layout, [end - 60, end])).count).toBeGreaterThan(0)
  })

  it("begins at the logo's upper edge and thins the rings out evenly", () => {
    const uniforms = at(12, LAYOUTS.phone)
    expect(uniforms.fade[0]).toBeCloseTo(247.5, 6)
    const whole = { ...uniforms, fade: [1e6, 2e6] }
    const left = (rows: number[]) => {
      const [faded, unfaded] = [draw(uniforms, LAYOUTS.phone, rows), draw(whole, LAYOUTS.phone, rows)]
      const sum = ({ pixels }: typeof faded) => pixels.reduce((all, byte, at) => (at % 4 === 3 ? all + byte : all), 0)
      return sum(faded) / sum(unfaded)
    }
    expect(left([0, 247])).toBe(1)
    // Halfway between the logo's upper edge and the block, half is left.
    expect(left([441, 451])).toBeCloseTo(0.5, 1)
  })

  it('leaves no ring for after the wave, on a tablet and on a phone on its side either', () => {
    for (const layout of [LAYOUTS.phone, LAYOUTS.tablet, LAYOUTS.side]) {
      const uniforms = at(WAVE + 1.21, layout)
      const rows = [0, uniforms.fade[1]]
      const [ended, everywhere] = [
        draw(uniforms, layout, rows),
        draw({ ...uniforms, fronts: [1e6, 0, 0, 0] }, layout, rows),
      ]
      expect(Buffer.compare(ended.pixels, everywhere.pixels)).toBe(0)
    }
  })
})

describe('the heavy ring', () => {
  /** The rings above the logo over a black ground, with the levels' offset and the count of passed rings set by hand. */
  const rings = (offset: number, count: number) =>
    draw({ ...at(12, LAYOUTS.phone), flow: [offset, count] }, LAYOUTS.phone, [0, 250], '#000000').pixels
  /** The share of bytes that differ by more than a sixteenth. */
  const differing = (one: Uint8Array, other: Uint8Array) =>
    one.reduce((count, byte, index) => (Math.abs(byte - other[index]) > 16 ? count + 1 : count), 0) / one.length

  it('is every fifth: the picture changes when the count moves by one, and not when it moves by five', () => {
    expect(differing(rings(0.1, 0), rings(0.1, 1))).toBeGreaterThan(0.005)
    expect(Buffer.compare(rings(0.1, 0), rings(0.1, 5))).toBe(0)
  })

  it('stays the heavy one while it grows past a whole ring distance', () => {
    // Just before and just after the offset starts over, every ring stands where it stood.
    expect(differing(rings(0.2599, 2), rings(0.0001, 3))).toBeLessThan(0.0005)
    expect(differing(rings(0.2599, 2), rings(0.0001, 2))).toBeGreaterThan(0.005)
  })

  it('has the same count five ring distances later, and the next count one ring distance later', () => {
    // At the calm pace a ring distance takes 0.26 / 0.16 = 1.625 s. At 20 s the levels have sunk by 3.2 + 0.6:
    // fourteen ring distances and 0.16.
    const [first, next, fifth] = [20, 21.625, 28.125].map((time) => at(time, LAYOUTS.phone).flow)
    expect(first[1]).toBe(4)
    expect(next[1]).toBe(0)
    expect(fifth[1]).toBe(4)
    for (const flow of [first, next, fifth]) expect(flow[0]).toBeCloseTo(0.16, 9)
  })
})

describe('a knock', () => {
  const knocked = (...times: number[]) => ({ knocks: times.reduce(knock, NO_KNOCKS) })
  /** Where a picture differs from the one without bright lines, as distances from the summit. */
  const lines = (uniforms: Uniforms) => {
    const [lit, plain] = [draw(uniforms, LAYOUTS.phone), draw({ ...uniforms, wakes: [0, 0, 0, 0] }, LAYOUTS.phone)]
    return [...pixelsOf(lit, uniforms.summit)]
      .filter(({ at: pixel }) => [0, 1, 2, 3].some((byte) => lit.pixels[pixel + byte] !== plain.pixels[pixel + byte]))
      .map(({ far }) => far / uniforms.unit)
  }

  it('draws its bright lines only in the band behind its own front', () => {
    const uniforms = at(20.5, LAYOUTS.phone, 'dark', 0, knocked(20))
    expect(uniforms.fronts[1]).toBeCloseTo(0.72, 1)
    const far = lines(uniforms)
    expect(far.length).toBeGreaterThan(200)
    expect(Math.max(...far)).toBeLessThanOrEqual(uniforms.fronts[1])
    expect(Math.min(...far)).toBeGreaterThanOrEqual(uniforms.fronts[1] - 0.38)
  })

  it('shows the bands of two waves at once', () => {
    const uniforms = at(20.8, LAYOUTS.phone, 'dark', 0, knocked(20, 20.7))
    const far = lines(uniforms)
    const [outer, inner] = [uniforms.fronts[1], uniforms.fronts[2]]
    expect(outer - 0.38).toBeGreaterThan(inner)
    expect(far.filter((at) => at <= inner).length).toBeGreaterThan(20)
    expect(far.filter((at) => at >= outer - 0.38).length).toBeGreaterThan(200)
    expect(far.filter((at) => at > inner && at < outer - 0.38)).toEqual([])
  })

  it('shows no ring where the landing has not brought the rings yet', () => {
    const uniforms = at(WAVE + 0.3, LAYOUTS.phone, 'dark', 0, knocked(WAVE + 0.01))
    const picture = draw({ ...uniforms, wakes: [0, 0, 0, 0] }, LAYOUTS.phone)
    const rings = spread(picture, uniforms.summit, (pixel) => picture.pixels[pixel + 3] > 0)
    expect(rings.farthest).toBeLessThanOrEqual(uniforms.fronts[0] * uniforms.unit)
  })

  it('leaves every ring in place once its push is over, one count further', () => {
    const [before, after] = [at(40, LAYOUTS.phone), at(40, LAYOUTS.phone, 'dark', 0, knocked(20))]
    expect(after.flow[0]).toBeCloseTo(before.flow[0], 9)
    expect(after.flow[1]).toBe((before.flow[1] + 1) % 5)
  })
})

describe('a pulled rock', () => {
  it('takes the summit along and leaves the fade where it was', () => {
    const uniforms = at(12, LAYOUTS.phone, 'dark', 0, { rock: { x: 60, y: -40 } })
    expect(uniforms).toMatchObject({ fade: [247.5, 645], summit: [261, 273.5] })
  })

  it('shows rings up to the corners that it moves away from', () => {
    const uniforms = at(12, LAYOUTS.tablet, 'dark', 0, { rock: { x: 200, y: 200 } })
    const everywhere = draw({ ...uniforms, fronts: [1e6, 0, 0, 0] }, LAYOUTS.tablet)
    expect(Buffer.compare(draw(uniforms, LAYOUTS.tablet).pixels, everywhere.pixels)).toBe(0)
  })
})

describe.each(Object.keys(LAYOUTS) as (keyof typeof LAYOUTS)[])('the texts over the rings: %s', (name) => {
  const layout = LAYOUTS[name]
  // From the moment the tagline has risen, over more than a minute of the rings' motion.
  const MOMENTS = [1.35, 1.5, 3, 9.4, 15.8, 22.2, 28.6, 35, 41.4, 47.8, 54.2, 60.6, 67]
  // Material's baseline surface and text stand in for the palette that Android derives from the violet.
  const GROUNDS = {
    dark: [IOS_ROLES.dark, { background: '#141218', text: '#e6e0e9' }],
    light: [IOS_ROLES.light, { background: '#fef7ff', text: '#1d1b20' }],
  }

  /** Every colour the rings take behind a text at those moments: red, green, blue and opacity as one number. */
  function behind(text: { height: number; top: number }, scheme: 'dark' | 'light') {
    const colours = new Set<number>()
    for (const moment of MOMENTS) {
      const { pixels } = draw(at(moment, layout, scheme), layout, [text.top, text.top + text.height])
      for (let pixel = 0; pixel < pixels.length; pixel += 4)
        colours.add(
          ((pixels[pixel] << 24) | (pixels[pixel + 1] << 16) | (pixels[pixel + 2] << 8) | pixels[pixel + 3]) >>> 0,
        )
    }
    return [...colours]
  }

  /** The least contrast of a text colour against those colours over a ground. */
  function least(colours: number[], { background, text }: { background: string; text: string }) {
    const ground = [1, 3, 5].map((start) => parseInt(background.slice(start, start + 2), 16))
    return colours.reduce((worst, colour) => {
      const opacity = (colour & 255) / 255
      const mixed = ground.map((channel, index) =>
        Math.round(((colour >>> (24 - 8 * index)) & 255) * opacity + channel * (1 - opacity)),
      )
      const seen = '#' + mixed.map((channel) => channel.toString(16).padStart(2, '0')).join('')
      return Math.min(worst, contrast(text, seen))
    }, Infinity)
  }

  it.each(['dark', 'light'] as const)('keeps the name at 3 to 1 and the tagline at 4.5 to 1: %s', (scheme) => {
    const [title, tagline] = [behind(layout.name, scheme), behind(layout.tagline, scheme)]
    for (const ground of GROUNDS[scheme]) {
      const plain = contrast(ground.text, ground.background)
      // Rings do pass behind both texts, so the bounds are held against something.
      expect(least(title, ground)).toBeLessThan(plain)
      expect(least(tagline, ground)).toBeLessThan(plain)
      expect(least(title, ground)).toBeGreaterThanOrEqual(3)
      expect(least(tagline, ground)).toBeGreaterThanOrEqual(4.5)
    }
  })
})
