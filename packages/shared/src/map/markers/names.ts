import { resolutionAt, toMercator } from '#geo/mercator'
import { fade, showsName } from '#map/markers/fade'
import type { LonLat } from '#map/markers/hull'
import { MARKER_SIZE, type MarkerKind } from '#map/markers/look'
import { markerRadius, markerZooms, type TapTarget } from '#map/markers/tap'
import type { Box } from '#map/reveal'

export interface Name extends Omit<Spot, 'radius'> {
  key: string
  /** Its name stays on this side, and the others make room. */
  settled?: Side
  /** Pixels from the marker's centre to the name on a side. */
  startOf: (side: Side) => number
  width: number
}

/** What an app knows about its names. */
export interface NameLook<T> {
  /** Pixels between a marker's edge and its name. */
  gap: number
  ringOf: (marker: T) => Ring | undefined
  /** The open place's key. */
  selected?: string
  widthOf: (marker: T) => number
}

/** The closed outline of an area or sector around its marker's centre, in map metres, y down. */
export type Ring = [x: number, y: number][]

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
/** Gives each square a number of its own up to zoom 23. */
const ROW = 2 ** 24
/** From the lowest point of an outline to a name below it. */
export const FOOT_GAP = 4
/** A name that starts further than this from its marker looks like another's. */
const REACH = 50

/** What a name covers on one side of its marker. */
export const boxOf = ({ startOf, width, x, y }: Omit<Name, 'key'>, side: Side): Box => {
  const start = startOf(side)
  if (side === 'right') return [x + start, y - NAME_HEIGHT / 2, x + start + width, y + NAME_HEIGHT / 2]
  if (side === 'left') return [x - start - width, y - NAME_HEIGHT / 2, x - start, y + NAME_HEIGHT / 2]
  const top = side === 'below' ? y + start : y - start - NAME_HEIGHT
  return [x - width / 2, top, x + width / 2, top + NAME_HEIGHT]
}

const shared = (a: Box, b: Box) =>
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

export function ringAround(centre: LonLat, hull: LonLat[]): Ring {
  const [x, y] = toMercator(centre)
  return hull.map((corner) => {
    const [cx, cy] = toMercator(corner)
    return [cx - x, y - cy]
  })
}

/** Metres from an outline's centre down to its lowest corner. */
export const footOf = (ring: Ring) => ring.reduce((most, [, y]) => Math.max(most, y), -Infinity)

const across = new WeakMap<Ring, number>()

/** The longer side of the box around an outline, in its own unit. Kept: every side of a name asks for it. */
export function acrossOf(ring: Ring): number {
  let width = across.get(ring)
  if (width == null) across.set(ring, (width = longerSide(ring)))
  return width
}

function longerSide(ring: Ring): number {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const [x, y] of ring) {
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
  }
  return Math.max(right - left, bottom - top)
}

/** An outline this wide shows around its marker: two thirds of it, because it is not always centred under it. */
export const shownWidth = (kind: MarkerKind) => (MARKER_SIZE[kind] * 2) / 3

/** Whether its own marker hides an outline. */
export const isCovered = (marker: TapTarget, ring: Ring | undefined, zoom: number, selected?: string): boolean =>
  ring != null &&
  acrossOf(ring) / resolutionAt(zoom) < shownWidth(marker.kind) &&
  fade('marker', zoom, markerZooms(marker, selected)) === 1

/** Whether its marker has handed over to its children: a name then takes the middle. */
export const isAlone = (marker: TapTarget, zoom: number, selected?: string): boolean =>
  fade('marker', zoom, markerZooms(marker, selected)) < 0.05

/** Pixels from a marker's centre to a name right beside it. */
export const besideMarker = (
  marker: TapTarget,
  zoom: number,
  { gap, selected }: { gap: number; selected?: string },
): number => (isAlone(marker, zoom, selected) ? 0 : markerRadius(marker, selected) + gap)

interface NamePlace {
  gap: number
  /** Pixels per unit of the line. */
  scale?: number
  start: number
  width: number
}

interface Taken {
  box: Box
  /** The last question that counted it: a box lies in several cells. */
  seen: number
  weight: number
}

/** Pixels from a marker's centre to its name: past its outline where that would run through the name. */
export function nameStart<T extends TapTarget>(marker: T, zoom: number, side: Side, look: NameLook<T>): number {
  const { gap, selected } = look
  const start = besideMarker(marker, zoom, look)
  const ring = look.ringOf(marker)
  if (ring == null) return start
  // Below the marker's place can lie outside a small outline. Selected, the middle would be on its own blocks.
  if (isAlone(marker, zoom, selected))
    return marker.key === selected ? footOf(ring) / resolutionAt(zoom) + FOOT_GAP : start
  if (isCovered(marker, ring, zoom, selected)) return start
  return startPast(ring, side, { gap, scale: 1 / resolutionAt(zoom), start, width: look.widthOf(marker) })
}

/** How far down (`across` is 0) or right (1) the edge from `a` to `b` is at a position on the other axis. One straight
 *  away from the marker is there with both its ends: `end` picks one. */
const awayAt = (a: Ring[number], b: Ring[number], end: Ring[number], across: 0 | 1, at: number): number => {
  const away = across === 0 ? 1 : 0
  if (a[across] === b[across]) return end[away]
  return a[away] + ((b[away] - a[away]) / (b[across] - a[across])) * (at - a[across])
}

/** Whether `line` runs through a name on a side, or does once it has grown up to `grow` times, and how far from the
 *  centre it reaches over the name's width, in pixels. A loop without arrays: a large region asks ten thousand times. */
export function reachOver(
  line: Ring,
  side: Side,
  { gap, grow = 1, scale = 1, start, width }: NamePlace & { grow?: number },
): { crosses: boolean; far: number } {
  const flat = side === 'left' || side === 'right'
  const across = flat ? 1 : 0
  const sign = side === 'above' || side === 'left' ? -scale : scale
  const half = (flat ? NAME_HEIGHT : width) / 2 / scale
  const end = start + (flat ? width : NAME_HEIGHT)
  let crosses = false
  let far = -Infinity
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]
    const b = line[i]
    const low = Math.max(Math.min(a[across], b[across]), -half)
    const high = Math.min(Math.max(a[across], b[across]), half)
    if (low > high) continue
    const one = sign * awayAt(a, b, a, across, low)
    const other = sign * awayAt(a, b, b, across, high)
    const furthest = Math.max(one, other)
    far = Math.max(far, furthest)
    // Edge by edge: one above the name and one beyond it are no line through it.
    if (Math.min(one, other) < end && furthest * grow > start - gap) crosses = true
  }
  return { crosses, far }
}

/** What of an open place has to show on screen: its marker at `at`, its name below and its outline, if any. */
export function selectionBox(
  [x, y]: [x: number, y: number],
  { outline, radius, start, width }: { outline?: Box; radius: number; start: number; width: number },
): Box {
  const half = Math.max(radius, width / 2)
  const foot = y + start + NAME_HEIGHT
  if (outline == null) return [x - half, y - radius, x + half, foot]
  const [left, top, right, bottom] = outline
  return [Math.min(left, x - half), Math.min(top, y - radius), Math.max(right, x + half), Math.max(bottom, foot)]
}

/** Where a name of `width` starts on a side, in pixels from its marker's centre: at `start`, or past the closed `line`
 *  around the marker where that would run through the name. `line` is from the centre, y down. */
export function startPast(line: Ring, side: Side, place: NamePlace): number {
  const { crosses, far } = reachOver(line, side, place)
  return crosses ? Math.round(far) + place.gap : place.start
}

/** Where each name goes that shows whatever it covers with the map at `zoom`, a whole one, by marker key. The area or
 *  sector with more routes chooses first, the open one stays below. */
export function sureNames<T extends TapTarget & { at: LonLat; count: number }>(
  markers: T[],
  zoom: number,
  look: NameLook<T>,
): Map<string, { side: Side; start: number }> {
  const { selected } = look
  const resolution = resolutionAt(zoom)
  const spots = markers
    .filter(({ kind }) => kind === 'area' || kind === 'sector')
    .map((marker) => {
      const [x, y] = toMercator(marker.at)
      return { marker, radius: markerRadius(marker, selected), x: x / resolution, y: -y / resolution }
    })
  const drawn = spots.filter(({ marker }) => fade('marker', zoom, markerZooms(marker, selected)) > 0)
  const names = spots
    .filter(({ marker }) => marker.key === selected || showsName(zoom, marker.zooms))
    // Plain order: a thousand names compared by locale take a third of a second on a phone.
    .sort((a, b) => b.marker.count - a.marker.count || (a.marker.key < b.marker.key ? -1 : 1))
    .map(({ marker, x, y }): Name => {
      // Asked for several times a side while the names are placed.
      const starts: Partial<Record<Side, number>> = {}
      return {
        key: marker.key,
        settled: marker.key === selected ? 'below' : undefined,
        startOf: (side) => (starts[side] ??= nameStart(marker, zoom, side, look)),
        width: look.widthOf(marker),
        x,
        y,
      }
    })
  const sides = placeNames(names, drawn)
  return new Map(
    names.map(({ key, startOf }) => {
      const side = sides.get(key)!
      return [key, { side, start: startOf(side) }]
    }),
  )
}

/** What is already placed, by square of the screen: a large region has a thousand names. */
function createTaken() {
  const cells = new Map<number, Taken[]>()
  let round = 0
  /** Every cell a box touches, by number: text keys are slow without a compiler, as on a phone. */
  const each = ([left, top, right, bottom]: Box, visit: (key: number) => void) => {
    for (let x = Math.floor(left / CELL); x <= right / CELL; x++) {
      for (let y = Math.floor(top / CELL); y <= bottom / CELL; y++) visit(x * ROW + y)
    }
  }
  return {
    add(box: Box, weight: number) {
      const one = { box, seen: 0, weight }
      each(box, (key) => {
        const cell = cells.get(key)
        if (cell == null) cells.set(key, [one])
        else cell.push(one)
      })
    },
    cost(box: Box): number {
      let sum = 0
      round++
      each(box, (key) => {
        for (const one of cells.get(key) ?? []) {
          if (one.seen === round) continue
          one.seen = round
          sum += shared(box, one.box) * one.weight
        }
      })
      return sum
    },
  }
}
