/** How marker pictures load. jsdom draws nothing, so what is on them is looked at on a device. */
import ImageState from 'ol/ImageState'
import { shared } from 'ol/style/IconImageCache'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pictureIcon, pictureOf, SHEET_LIMIT } from './sheet'

let picture = 0
const svg = (text = `picture ${picture++}`) => `<svg xmlns="x" width="30" height="30"><text>${text}</text></svg>`
const icon = (markup: string) => pictureIcon(pictureOf(markup), {})

/** What the browser was asked to read, one entry per SVG. */
const sheets: string[] = []
let decode: () => Promise<void>

beforeEach(() => {
  sheets.length = 0
  decode = () => Promise.resolve()
  vi.stubGlobal(
    'Image',
    class {
      set src(src: string) {
        sheets.push(decodeURIComponent(src))
      }
      decode = () => decode()
    },
  )
  const context = { drawImage: vi.fn(), scale: vi.fn() }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as never)
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('pictureIcon', () => {
  it('reads all pictures that a frame asks for as one', async () => {
    const [a, b] = [icon(svg('first')), icon(svg('second'))]
    a.load()
    b.load()
    expect(a.getImageState()).toBe(ImageState.LOADING)
    await Promise.all([a.ready(), b.ready()])
    expect(sheets).toHaveLength(1)
    expect(sheets[0]).toMatch(/first.*second/)
    expect([a, b].map((one) => one.getImageState())).toEqual([ImageState.LOADED, ImageState.LOADED])
    expect(a.getSize()).toEqual([30, 30])
  })

  it('reads the same picture once, however many markers show it', async () => {
    const markup = svg()
    const first = icon(markup)
    first.load()
    await first.ready()
    expect(icon(markup).getImageState()).toBe(ImageState.LOADED)
  })

  it('still has a picture that OpenLayers threw out of its full cache', async () => {
    const picture = pictureOf(svg())
    const first = pictureIcon(picture, {})
    first.load()
    await first.ready()
    shared.clear()
    expect(pictureIcon(picture, { opacity: 0.5 }).getImageState()).toBe(ImageState.LOADED)
  })

  it('leaves the frame that asks alone, and reads after it', async () => {
    const one = icon(svg())
    one.load()
    await Promise.resolve()
    expect(sheets).toEqual([])
    await one.ready()
    expect(sheets).toHaveLength(1)
  })

  it('splits many, so that no frame has to wait for all of them', async () => {
    const icons = Array.from({ length: SHEET_LIMIT + 1 }, () => icon(svg()))
    for (const one of icons) one.load()
    await Promise.all(icons.map((one) => one.ready()))
    expect(sheets).toHaveLength(2)
  })

  it('reports a picture the browser cannot read, so that nothing waits for it', async () => {
    decode = () => Promise.reject(new Error('unreadable'))
    const one = icon(svg())
    one.load()
    await one.ready()
    expect(one.getImageState()).toBe(ImageState.ERROR)
  })
})
