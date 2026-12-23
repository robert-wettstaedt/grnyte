export interface Name extends Omit<Spot, 'radius'> {
  key: string
  /** Its name stays on this side, and the others make room. */
  settled?: Side
  /** Pixels from the marker's centre to the name on a side. */
  startOf: (side: Side) => number
  width: number
}

export type NameBox = [left: number, top: number, right: number, bottom: number]

export type Side = 'above' | 'below' | 'left' | 'right'

/** A marker on screen, in pixels. */
export interface Spot {
  radius: number
  x: number
  y: number
}

/** Of a name, halo included. */
export const NAME_HEIGHT = 18
/** The first one wins where two are equally free. */
const SIDES: Side[] = ['below', 'above', 'right', 'left']
/** A name over a marker can be read, a name over a name cannot. */
const NAME_WEIGHT = 4
const CELL = 128
/** A name that starts further than this from its marker looks like another's. */
const REACH = 50

/** What a name covers on one side of its marker. */
export const boxOf = ({ startOf, width, x, y }: Omit<Name, 'key'>, side: Side): NameBox => {
  const start = startOf(side)
  if (side === 'right') return [x + start, y - NAME_HEIGHT / 2, x + start + width, y + NAME_HEIGHT / 2]
  if (side === 'left') return [x - start - width, y - NAME_HEIGHT / 2, x - start, y + NAME_HEIGHT / 2]
  const top = side === 'below' ? y + start : y - start - NAME_HEIGHT
  return [x - width / 2, top, x + width / 2, top + NAME_HEIGHT]
}

const shared = (a: NameBox, b: NameBox) =>
  Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]))

/** The side of its marker where each name covers the least, the first in the list choosing first. */
export function placeNames(names: Name[], markers: Spot[]): Map<string, Side> {
  const taken = createTaken()
  for (const { radius, x, y } of markers) taken.add([x - radius, y - radius, x + radius, y + radius], 1)
  const places = new Map<string, Side>()
  const settle = (name: Name, side: Side) => {
    places.set(name.key, side)
    taken.add(boxOf(name, side), NAME_WEIGHT)
  }
  for (const name of names) if (name.settled) settle(name, name.settled)
  for (const name of names) {
    if (name.settled) continue
    let best: Side = 'below'
    let least = Infinity
    for (const side of SIDES) {
      const far = Math.max(0, name.startOf(side) - REACH) * NAME_HEIGHT * NAME_WEIGHT
      const cost = taken.cost(boxOf(name, side)) + far
      if (cost < least) [best, least] = [side, cost]
      if (cost === 0) break
    }
    settle(name, best)
  }
  return places
}

/** Where a name of `width` starts on a side, in pixels from its marker's centre: at `start`, or past the closed `line`
 *  around the marker where that would run through the name. `line` is in pixels from the centre, y down. */
export function startPast(
  line: [number, number][],
  side: Side,
  { gap, start, width }: { gap: number; start: number; width: number },
): number {
  const flat = side === 'left' || side === 'right'
  const [half, depth] = flat ? [NAME_HEIGHT / 2, width] : [width / 2, NAME_HEIGHT]
  const sign = side === 'above' || side === 'left' ? -1 : 1
  // Across the name, and away from the marker.
  const points = line.map(([x, y]) => (flat ? [y, sign * x] : [x, sign * y]))
  const edges = points.slice(1).flatMap((b, i) => stretchOf(points[i], b, half))
  // Edge by edge: one above the name and one beyond it are no line through it.
  const crosses = edges.some(([near, far]) => near < start + depth && far > start - gap)
  return crosses ? Math.round(Math.max(...edges.map(([, far]) => far))) + gap : start
}

/** What is already placed, by square of the screen: a large region has a thousand names. */
function createTaken() {
  const cells = new Map<string, { box: NameBox; weight: number }[]>()
  const over = ([left, top, right, bottom]: NameBox) => {
    const keys: string[] = []
    for (let x = Math.floor(left / CELL); x <= right / CELL; x++) {
      for (let y = Math.floor(top / CELL); y <= bottom / CELL; y++) keys.push(`${x},${y}`)
    }
    return keys
  }
  return {
    add(box: NameBox, weight: number) {
      const one = { box, weight }
      for (const key of over(box)) {
        const cell = cells.get(key)
        if (cell == null) cells.set(key, [one])
        else cell.push(one)
      }
    },
    cost(box: NameBox): number {
      const near = new Set(over(box).flatMap((key) => cells.get(key) ?? []))
      return [...near].reduce((sum, one) => sum + shared(box, one.box) * one.weight, 0)
    },
  }
}

/** How near and how far the edge from `a` to `b` runs over a name that reaches `half` to both sides, if it does. */
function stretchOf(a: number[], b: number[], half: number): [near: number, far: number][] {
  const [low, high] = [Math.max(Math.min(a[0], b[0]), -half), Math.min(Math.max(a[0], b[0]), half)]
  if (low > high) return []
  const at = (across: number) => a[1] + ((b[1] - a[1]) * (across - a[0])) / (b[0] - a[0])
  const ends = a[0] === b[0] ? [a[1], b[1]] : [at(low), at(high)]
  return [[Math.min(...ends), Math.max(...ends)]]
}
