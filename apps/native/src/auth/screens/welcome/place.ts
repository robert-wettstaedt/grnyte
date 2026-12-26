import { windowSize } from '../../../shell/windowSize'
import { OVERSHOOT } from './timeline'

/** What the page reads of its own layout, in the scroll view's content. */
export type Layout = { blockTop: number; logoLeft: number; logoTop: number }

/** The gap between the page's upper part and its block. */
export const BLOCK_GAP = 16

/** The page's content is at most this wide. */
export const CONTENT_WIDTH = 440

/** The logo's side where the window is not low, and on the splash. The rings' ground is measured against it. */
export const LOGO_SIDE = 132

/**
 * Where the logo stands once its landing has gone `share` of its way. It starts as the splash shows it: at `LOGO_SIDE`,
 * in the window's middle. Past its place it never leaves the safe area.
 */
export function landing(
  page: {
    logoLeft: number
    logoTop: number
    safeTop: number
    size: number
    window: { height: number; width: number }
  },
  share: number,
) {
  'worklet'
  const x = page.window.width / 2 - page.size / 2 - page.logoLeft
  const y = page.window.height / 2 - page.size / 2 - page.logoTop
  const left = 1 - share
  // The whole pass gets smaller where it would not fit, so it slows down and does not hit an edge.
  const fits = left < 0 && y > 0 ? Math.min(1, (page.logoTop - page.safeTop) / (y * OVERSHOOT)) : 1
  return { scale: 1 + (LOGO_SIDE / page.size - 1) * Math.max(0, left), x: x * left, y: y * left * fits }
}

/** The logo's side: smaller where the window is low, as on a phone on its side. */
export function logoSize(window: { height: number; width: number }) {
  return windowSize(window).height === 'compact' ? 76 : LOGO_SIDE
}
