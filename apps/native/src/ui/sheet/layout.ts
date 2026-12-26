import { CARD_WIDTH, PANEL_GAP, PANEL_WIDTH, surfaceOf, type Surface } from '../../map/place/surface'
import { fitted } from '../../media/viewer/page/zoom'
import { SHARE } from './heights'

type Window = { height: number; width: number }

/** The least width beside a panel. With less, as in a split screen, a sheet under the picture leaves it more. */
const LEAST_BESIDE = 240

/**
 * Where the details stand in `window`: as an open place on the map, but never beside a picture left too narrow. Where
 * a panel would stand and the picture's shape is known, a sheet at its middle height instead if that shows it larger.
 */
export function layoutOf(window: Window, aspect?: number): Surface {
  const surface = surfaceOf(window)
  if (surface === 'sheet') return surface
  const beside = window.width - (surface === 'card' ? CARD_WIDTH : PANEL_WIDTH) - 3 * PANEL_GAP
  if (beside < LEAST_BESIDE) return 'sheet'
  // A window too low for a sheet keeps its card.
  if (surface === 'card' || aspect == null) return surface
  const above = fitted({ height: window.height * (1 - SHARE), width: window.width }, aspect)
  return above.width > fitted({ height: window.height, width: beside }, aspect).width ? 'sheet' : surface
}

/** Where the details stand in a measured `window`, and how far below the top inset they start for a header `top` high. */
export function placed(window: undefined | Window, top: number | undefined, inset: number, aspect?: number) {
  return { below: Math.max(0, (top ?? inset) - inset), surface: window && layoutOf(window, aspect) }
}
