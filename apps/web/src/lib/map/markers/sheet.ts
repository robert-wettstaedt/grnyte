import ImageState from 'ol/ImageState.js'
import Icon, { type Options } from 'ol/style/Icon.js'
import IconImage from 'ol/style/IconImage.js'
import { shared } from 'ol/style/IconImageCache.js'
import { svgUri } from './svg'

/** Pictures on one sheet: reading this many fits between two frames on a phone. */
export const SHEET_LIMIT = 32

const waiting: SheetPicture[] = []

/** One marker's picture. A phone needs milliseconds to read an SVG, however small, so many are read as one. */
class SheetPicture extends IconImage {
  readonly size: number
  #canvas: HTMLCanvasElement | null = null
  #done = () => {}
  readonly #ready = new Promise<void>((resolve) => (this.#done = resolve))
  #state: (typeof ImageState)[keyof typeof ImageState] = ImageState.IDLE

  constructor(
    readonly src: string,
    readonly svg: string,
    readonly ratio: number,
  ) {
    super(null, src, { crossOrigin: null }, ImageState.IDLE, null)
    this.size = Number(/width="(\d+)"/.exec(svg)![1])
  }

  finish(canvas: HTMLCanvasElement | null) {
    this.#canvas = canvas
    this.#state = canvas == null ? ImageState.ERROR : ImageState.LOADED
    this.#done()
    this.dispatchEvent('change')
  }

  // Taps are measured from the markers' centres (`hitsAt`), and OpenLayers' own check of each picture is slow.
  override getHitDetectionImage() {
    return this.#canvas!
  }

  override getImage() {
    return this.#canvas!
  }

  override getImageState() {
    return this.#state
  }

  override getPixelRatio() {
    return this.ratio
  }

  override getSize() {
    return [this.size, this.size]
  }

  override load() {
    if (this.#state !== ImageState.IDLE) return
    this.#state = ImageState.LOADING
    if (waiting.length === 0) setTimeout(readWaiting)
    waiting.push(this)
  }

  override ready() {
    return this.#ready
  }
}

export function pictureIcon(picture: SheetPicture, options: Options): Icon {
  // `Icon` looks here before it loads a picture itself. OpenLayers empties a part of it when it is full.
  if (shared.get(picture.src, null) == null) shared.set(picture.src, null, picture)
  return new Icon({ ...options, src: picture.src })
}

/** The picture of `svg`, a square one with its size in `width`: the same one for every marker that looks alike. */
export function pictureOf(svg: string): SheetPicture {
  const ratio = devicePixelRatio
  const src = `${svgUri(svg)}#${ratio}`
  const known = shared.get(src, null) as null | SheetPicture
  if (known != null) return known
  const picture = new SheetPicture(src, svg, ratio)
  shared.set(src, null, picture)
  return picture
}

function draw(size: number, ratio: number, paint: (context: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = Math.ceil(size * ratio)
  paint(canvas.getContext('2d')!)
  return canvas
}

async function readSheet(pictures: SheetPicture[]) {
  const cell = Math.max(...pictures.map(({ size }) => size))
  const columns = Math.ceil(Math.sqrt(pictures.length))
  const side = columns * cell
  const place = (index: number) => [(index % columns) * cell, Math.floor(index / columns) * cell]
  const parts = pictures.map(({ svg }, index) => {
    const [x, y] = place(index)
    return svg.replace('<svg ', `<svg x="${x}" y="${y}" `)
  })
  const image = new Image()
  image.src = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}">${parts.join('')}</svg>`)
  try {
    await image.decode()
  } catch {
    for (const picture of pictures) picture.finish(null)
    return
  }
  const { ratio } = pictures[0]
  const sheet = draw(side, ratio, (context) => {
    context.scale(ratio, ratio)
    context.drawImage(image, 0, 0)
  })
  for (const [index, picture] of pictures.entries()) {
    const [x, y] = place(index)
    picture.finish(draw(picture.size, ratio, (context) => context.drawImage(sheet, -x * ratio, -y * ratio)))
  }
}

function readWaiting() {
  void readSheet(waiting.splice(0, SHEET_LIMIT))
  if (waiting.length > 0) setTimeout(readWaiting)
}
