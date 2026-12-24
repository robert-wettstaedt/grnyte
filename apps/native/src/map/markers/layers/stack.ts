import { HULL_ORDER, LABEL_PRIORITY, MARKER_ORDER, type MarkerKind } from '@grnyte/shared/map/markers/look'

/** An empty layer over each part of the stack. Whatever is mounted, then or later, goes under the one of its part. Not a
 *  `background` one: Android adds a layer before its paint, and that one starts out black. */
export const over = (part: string, kind?: MarkerKind) => `over-${part}${kind == null ? '' : `-${kind}`}`
const overKinds = (part: string, order: MarkerKind[]) => order.map((kind) => over(part, kind)).reverse()
export const STACK = [
  ...overKinds('tint', HULL_ORDER),
  ...overKinds('outline', HULL_ORDER),
  over('open'),
  over('preview'),
  ...overKinds('name', LABEL_PRIORITY),
  over('dot'),
  ...overKinds('marker', MARKER_ORDER),
  over('clear'),
  over('sure'),
]

/** The lowest layer of the reader's position: every marker layer goes under it. */
export const POSITION_LAYER = 'position-circle'
