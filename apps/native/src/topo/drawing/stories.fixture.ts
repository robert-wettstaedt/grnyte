import { convertPathToPoints } from '@grnyte/shared/topo/path'
import type { RowTopo } from '../data/topoQuery'
import type { LineInput } from './draw'

const line = (id: number, path: string, more: Partial<LineInput> = {}): LineInput => ({
  gradeFk: undefined,
  id,
  number: id,
  points: convertPathToPoints(path),
  topType: 'top',
  ...more,
})

/** Two lines from one hold, a two-hold start that tops out, a line whose start the photo does not show, a hard one. */
export const LINES = [
  line(1, 'M0.15,0.8 L0.12,0.5 L0.2,0.2 Z', { gradeFk: 3 }),
  line(2, 'M0.15,0.8 L0.3,0.55 L0.35,0.25 Z', { gradeFk: 9 }),
  line(3, 'M0.5,0.85 L0.55,0.5 L0.5,0.15 Z M0.6,0.8', { gradeFk: 14, topType: 'topout' }),
  line(4, 'L0.75,0.97 L0.8,0.5 L0.72,0.2 Z'),
  line(5, 'M0.9,0.8 L0.92,0.3 Z', { gradeFk: 20 }),
]

/** A route's in its row; without the line, a block's. */
export const ROW_TOPO: RowTopo = {
  line: { ...LINES[2], name: 'Arête', routeId: 3 },
  view: { height: 3000, path: '/topo.jpg', width: 4000 },
}
/** Its photo does not load. */
export const ROW_TOPO_GONE: RowTopo = { view: { ...ROW_TOPO.view, path: '/fail.jpg' } }

/** After an edit that moved line 2 and the top of line 3, erased a line on the right and left line 5 alone. */
export const EDITED = [
  line(-2, 'M0.2,0.85 L0.4,0.6 L0.42,0.3 Z', { ghost: true, number: undefined }),
  line(-3, 'M0.5,0.85 L0.62,0.5 L0.66,0.2 Z M0.6,0.8', { ghost: true, number: undefined, topType: 'topout' }),
  line(-6, 'M0.75,0.9 L0.8,0.5 L0.72,0.2 Z', { ghost: true, number: undefined }),
  ...[LINES[1], LINES[2], LINES[4]].map((each) => ({ ...each, number: undefined })),
]
