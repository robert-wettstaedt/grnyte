import { getGradeBand, getGradeColor, GRADE_TEXT_COLORS, UNGRADED_TEXT_COLOR } from '@grnyte/shared/theme/colors'
import { buildLine, topMarkerD, type TopoPoint } from '@grnyte/shared/topo/path'
import type { Size } from '../../media/viewer/page/zoom'

/** Everything of a topo's lines, in the photo's own coordinates. */
export interface Drawing {
  /** Units of the space per dp on the screen: a width in dp times this stays that wide at any photo size. */
  dp: number
  /** The size the photo has on the screen at fit. */
  drawn: Size
  holds: Hold[]
  /** In the order they are painted. The marked one is painted once more, over them all. */
  lines: DrawnLine[]
  space: Size
  /** The size of markers, as a share of the photo: they stay sized to the rock. */
  unit: number
}

export interface DrawnLine {
  /** The number's disc. None for a line without a number. */
  badge: undefined | { r: number; text: string; textColor: string; x: number; y: number }
  /** Across several start holds, or empty. */
  bracket: string
  color: string
  d: string
  /** Where a line was before an edit: dashed. */
  ghost?: boolean
  id: number
  /** The end marker, or empty where the photo does not show the top. */
  marker: string
}

export interface Hold {
  color: string
  /** Every line that starts here. */
  ids: number[]
  key: string
  x: number
  y: number
}

export interface LineInput {
  /** Where a line was before an edit. It comes before the lines of today, which lie on top. */
  ghost?: boolean
  gradeFk: number | undefined
  id: number
  /** The guidebook number at the foot of the line. */
  number?: number
  points: TopoPoint[]
  topType: 'top' | 'topout'
}

/** For a photo that just fits `box`. */
export function drawingOf(lines: LineInput[], space: Size, box: Size): Drawing {
  const width = Math.min(box.width, (box.height * space.width) / space.height)
  const drawn = { height: (width * space.height) / space.width, width }
  const unit = Math.min(space.width, space.height) * 0.016
  const built = lines.map((line) => {
    const { anchor, bracket, d, starts, top } = buildLine(line.points, true, space.width, space.height)
    const band = getGradeBand(line.gradeFk)
    const color = getGradeColor(line.gradeFk)
    const badge =
      line.number == null || anchor == null
        ? undefined
        : {
            r: unit * 1.5,
            text: String(line.number),
            textColor: band == null ? UNGRADED_TEXT_COLOR : GRADE_TEXT_COLORS[band - 1],
            x: anchor.x,
            // Kept inside the frame.
            y: Math.min(anchor.y + unit * 3, space.height - unit * 1.6),
          }
    const marker = top == null ? '' : topMarkerD(top, line.topType, unit)
    return { drawn: { badge, bracket, color, d, ghost: line.ghost, id: line.id, marker }, starts }
  })

  // A shared hold is drawn once, in the colour of the last line through it: the one on top there.
  const holds = new Map<string, Hold>()
  for (const { drawn: line, starts } of built) {
    // Nothing starts there today.
    if (line.ghost) continue
    for (const start of starts) {
      const key = `${Math.round(start.x)},${Math.round(start.y)}`
      const hold = holds.get(key) ?? { color: line.color, ids: [], key, x: start.x, y: start.y }
      hold.ids.push(line.id)
      hold.color = line.color
      holds.set(key, hold)
    }
  }

  return {
    dp: space.width / drawn.width,
    drawn,
    holds: [...holds.values()],
    lines: built.map((line) => line.drawn),
    space,
    unit,
  }
}

/** The space the lines are drawn in: the stored photo's pixels, which legacy paths were drawn against, else its shape. */
export function spaceOf(stored: Partial<Size>, aspect: number | undefined): Size | undefined {
  if (stored.width && stored.height) return { height: stored.height, width: stored.width }
  return aspect ? { height: 1000, width: 1000 * aspect } : undefined
}

/** How much finer the lines are drawn once the photo is enlarged. More costs memory: the drawing is a picture. */
export const DETAIL = 2

/**
 * What the stage shows of a topo: nothing drawn until the photo's shape is known, stored or as `loaded`. Above a sheet
 * that has come up only `seen` of the box shows and all of it is drawn smaller, by `shrunk`.
 */
export function stageOf(topo: Partial<Size>, loaded: number | undefined, lines: LineInput[], box: Size, seen?: Size) {
  const space = spaceOf(topo, loaded)
  const shrunk = seen == null || seen.width === 0 ? 1 : box.width / seen.width
  const drawing = space && drawingOf(lines, space, box)
  return {
    aspect: space && space.width / space.height,
    drawing,
    /** As it is painted: widths stay what they are on the screen. */
    painted: drawing && { ...drawing, dp: drawing.dp / shrunk },
    /** Of the stored photo. */
    pixels: topo.width && topo.height ? topo.width * topo.height : undefined,
    shrunk,
  }
}

/** How strong the other lines are while one is marked. */
const BEHIND = 0.33

/** The marked line, the one marked `before` it, which leaves, and how strong the others are. */
export function markingOf(drawing: Drawing | undefined, marked: number | undefined, before: number | undefined) {
  const line = drawing?.lines.find(({ id }) => id === marked)
  return {
    dim: line == null ? 1 : BEHIND,
    gone: drawing?.lines.find(({ id }) => id === before && id !== marked),
    line,
  }
}
