import { fadeStep } from '@grnyte/shared/map/markers/fade'
import type { Coordinate } from 'ol/coordinate.js'
import { buffer, containsExtent, getIntersection, type Extent } from 'ol/extent.js'
import type Feature from 'ol/Feature.js'
import Layer, { inView } from 'ol/layer/Layer.js'
import type VectorLayer from 'ol/layer/Vector.js'
import type { FrameState } from 'ol/Map.js'
import type { HitMatch } from 'ol/renderer/Map.js'
import ViewHint from 'ol/ViewHint.js'

/** Painted beyond each edge of the screen, in pixels: how far a drag goes before it needs a new painting. */
const AHEAD = 160
/** A new painting starts this many pixels early, because the graphics chip needs a moment to finish it. */
const MARGIN = 20
/** In a zoom, a painting lasts this many times as long as it took, so only few places are painted on every step.
 *  High, because a phone's graphics chip needs six times as long for the lines, which is not measured. */
const REST = 40
/** The same for one that follows the zoom: it is painted anew only while something fades, and that must keep up. */
const FOLLOWING_REST = 3

interface Painting {
  at: number
  cost: number
  /** What it shows in full. */
  extent: Extent
  frame: FrameState
  revision: number
  /** The zoom it was painted for. */
  zoom: number
}

/** One painting of its parts, moved between repaints: a phone cannot draw thousands of places again on every frame.
 *  A zoom stretches it, or with `follows` puts each marker and name in its new place at its own size. */
export class MarkerPicture extends Layer {
  readonly #element = document.createElement('div')
  #painting: Painting | undefined

  constructor(
    private readonly parts: VectorLayer[],
    private readonly options: { follows?: boolean; zIndex?: number } = {},
  ) {
    super({ zIndex: options.zIndex })
    // Its own layer on the graphics chip.
    this.#element.style.cssText = `position: absolute; inset: -${AHEAD}px; will-change: transform`
    for (const part of parts) part.on('change', () => this.changed())
  }

  /** The names painted at `at`, the closest first. */
  featuresAt(part: VectorLayer, at: Coordinate, tolerance: number): Feature[] {
    if (this.#painting == null) return []
    const found: Feature[] = []
    const near: HitMatch<void>[] = []
    const add = (feature: unknown) => void found.push(feature as Feature)
    part.getRenderer()?.forEachFeatureAtCoordinate(at, this.#painting.frame, tolerance, add, near)
    near.sort((a, b) => a.distanceSq - b.distanceSq)
    return [...found, ...near.map(({ feature }) => feature as Feature)]
  }

  override render(frame: FrameState): HTMLElement {
    if (this.#isDue(frame)) this.#paint(frame)
    else if (this.options.follows && this.#painting!.frame.viewState.resolution !== frame.viewState.resolution) {
      this.#place(frame, this.#painting!)
    }
    const { center, resolution } = this.#painting!.frame.viewState
    const { pixelRatio, viewState } = frame
    // Whole device pixels, or everything looks blurred once the map rests.
    const shift = (pixels: number) => Math.round((pixels / viewState.resolution) * pixelRatio) / pixelRatio + 0
    const [x, y] = [shift(center[0] - viewState.center[0]), shift(viewState.center[1] - center[1])]
    this.#element.style.transform = `translate(${x}px, ${y}px) scale(${resolution / viewState.resolution})`
    return this.#element
  }

  #covers({ extent, pixelRatio, size, viewState }: FrameState, painting: Painting): boolean {
    // It hangs from the map's top left corner, so in another size it would sit beside its place.
    if (size.some((side, i) => side + 2 * AHEAD !== painting.frame.size[i])) return false
    const needed = buffer(extent!, MARGIN * viewState.resolution)
    return painting.frame.pixelRatio === pixelRatio && containsExtent(painting.extent, needed)
  }

  #draw(
    frame: FrameState,
    drawPart: (part: VectorLayer, frame: FrameState, below: HTMLElement) => HTMLElement | null,
  ): FrameState {
    const states = this.parts.map((part) => part.getLayerState()).filter((state) => inView(state, frame.viewState))
    const wide: FrameState = {
      ...frame,
      declutter: {},
      extent: buffer(frame.extent!, AHEAD * frame.viewState.resolution),
      layerStatesArray: states,
      size: frame.size.map((side) => side + 2 * AHEAD),
      // As at rest: the parts paint in full, on whole pixels.
      viewHints: [0, 0],
    }

    let picture: HTMLElement | null = null
    for (const [index, state] of states.entries()) {
      wide.layerIndex = index
      // The first has nothing to paint into yet and makes the canvas, which OpenLayers' types leave out.
      picture = drawPart(state.layer as VectorLayer, wide, picture as unknown as HTMLElement) ?? picture
    }
    // As OpenLayers does: names look for room from the top part down, then everything is painted from the bottom up.
    for (const state of [...states].reverse()) state.layer.renderDeclutter(wide, state)
    for (const { layer } of states) layer.renderDeferred(wide)
    this.#element.replaceChildren(...(picture == null ? [] : [picture]))
    return wide
  }

  #isDue(frame: FrameState): boolean {
    if (this.#painting == null || !this.#covers(frame, this.#painting)) return true
    const { at, cost, frame: painted, revision } = this.#painting
    const sameScale = painted.viewState.resolution === frame.viewState.resolution
    if (this.#looksTheSame(frame, this.#painting) && revision === this.getRevision()) return false
    // Each picture that loads counts as a change, and dozens load as a drag brings new markers in: those can wait.
    if (sameScale && frame.viewHints[ViewHint.INTERACTING] > 0) return false
    // Twice the size, four times as soon: a stretched line gets thicker.
    const stretch = Math.max(1, painted.viewState.resolution / frame.viewState.resolution)
    const rest = this.options.follows ? FOLLOWING_REST : REST / stretch ** 2
    if (performance.now() - at >= rest * cost) return true
    frame.animate = true
    return false
  }

  #looksTheSame({ viewState }: FrameState, painting: Painting): boolean {
    if (this.options.follows) return fadeStep(painting.zoom) === fadeStep(viewState.zoom)
    return painting.frame.viewState.resolution === viewState.resolution
  }

  #paint(frame: FrameState) {
    const start = performance.now()
    const revision = this.getRevision()
    const wide = this.#draw(frame, (layer, wide, below) => layer.render(wide, below))
    const at = performance.now()
    this.#painting = { at, cost: at - start, extent: wide.extent!, frame: wide, revision, zoom: frame.viewState.zoom }
  }

  /** Draws what was last painted, without asking what each marker looks like now. */
  #place(frame: FrameState, painting: Painting) {
    const wide = this.#draw(frame, (layer, wide, below) => layer.getRenderer()!.renderFrame(wide, below))
    this.#painting = { ...painting, extent: getIntersection(painting.extent, wide.extent!), frame: wide }
  }
}
