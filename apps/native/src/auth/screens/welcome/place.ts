import { windowSize } from '../../../shell/windowSize'
import { OVERSHOOT } from './timeline'

/** What the page reads of its own layout, in the scroll view's content. */
export type Layout = { blockTop: number; logoLeft: number; logoTop: number }

/** The gap between the page's upper part and its block, which the landing keeps too. */
export const BLOCK_GAP = 16

/** The page's content is at most this wide. */
export const CONTENT_WIDTH = 440

/** The logo's side where the window is not low. The rings' ground is measured against it. */
export const LOGO_SIDE = 132

/** How far below its place the landing starts: in the window's middle, or higher where the block or the safe area is near. */
export function landFrom(page: {
  blockTop: number
  logoTop: number
  safeTop: number
  size: number
  window: { height: number }
}) {
  'worklet'
  const start = Math.min(page.window.height / 2 - page.size / 2, page.blockTop - BLOCK_GAP - page.size)
  return Math.max(0, Math.min(start - page.logoTop, (page.logoTop - page.safeTop) / OVERSHOOT))
}

/** The logo's side: smaller where the window is low, as on a phone on its side. */
export function logoSize(window: { height: number; width: number }) {
  return windowSize(window).height === 'compact' ? 76 : LOGO_SIDE
}
