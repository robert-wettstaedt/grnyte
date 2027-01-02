import type { LonLatBounds } from '@grnyte/shared/map/layers/stored'
import type { Scheme } from '../layout/features'
import type { Place } from '../places/places'
import { isSeen } from '../places/seen'
import { changesOf, NO_CHANGES, type Changes } from './changes'

/** `ready`: the data marks what fades, and the map lays it out unseen. `moving`: fading. `done`: the data marks nothing. */
export const STAGES = ['ready', 'moving', 'done'] as const
export const FADE_MS = 200

export interface Fading extends Changes {
  /** What the map was given before this set. */
  before: Place[]
  /** The view when this set began. */
  box?: LonLatBounds
  places: Place[]
  /** Counts the sets: the map is asked for it, to tell this set's tiles from those before. */
  set: number
  stage: (typeof STAGES)[number]
  /** Which of two layers takes this set. Taking turns, one set never shows with the opacity meant for the other. */
  turn: 0 | 1
  /** It took the place of a set that waited, whose tiles can still show: every band fades, not only its own. */
  wide?: true
}

/** How the map is asked whether it has laid out the tiles of a new set: a large region takes a phone a second, and a
 *  fade that starts before is over when they show. */
export const LAYOUT = { atMost: 2000, every: 25 }

/** What to draw once the map holds `places`. The first set of all is there at once. */
export function begin(
  last: Fading | undefined,
  places: Place[],
  scheme: Scheme,
  zoom: number | undefined,
  box?: LonLatBounds,
): Fading {
  if (last == null) return { ...NO_CHANGES, before: places, places, set: 0, stage: 'done', turn: 0 }
  if (last.places === places) return last
  const since = (before: Place[]) => (zoom == null ? NO_CHANGES : changesOf(before, places, scheme, zoom, box))
  const isSame = ({ fresh, gone }: Changes) => fresh.size + gone.length === 0
  const changes = since(last.places)
  // Nothing in view changed: a fade that runs goes on.
  if (isSame(changes) && last.stage !== 'done') {
    const came = new Set([...last.came, ...changes.came])
    return { ...last, came, left: [...last.left, ...changes.left], places }
  }
  // A set that still waits for its tiles never showed, and its tiles look like the set before: this one takes its
  // place and its turn, and waits for its own tiles even with nothing to fade.
  const waits = last.stage === 'ready'
  const before = waits ? last.before : inSight(last, isWaiting(last))
  const fades = before === last.places ? changes : since(before)
  const other = last.turn === 0 ? 1 : 0
  const set = last.set + 1
  if (waits) return { ...fades, before, box, places, set, stage: 'ready', turn: last.turn, wide: true }
  return { ...fades, before, box, places, set, stage: isSame(fades) ? 'done' : 'ready', turn: other }
}

/** The layers that fade: two for each part, which take turns. Not one layer with a `symbol-sort-key`: with that, markers
 *  blink whenever their tiles are laid out again. */
export const TURNS = (['gone', 'fresh'] as const).flatMap((part) => ([0, 1] as const).map((of) => ({ of, part })))

/** The data marks what fades: what comes is drawn by the fading layers alone. */
export const isWaiting = ({ stage }: Fading) => stage !== 'done'

/** What the map gets: first only the places in view, as it lays out everything it has before it shows any of it. */
export const inSight = ({ box, places }: Pick<Fading, 'box' | 'places'>, waiting: boolean) =>
  waiting ? places.filter((place) => isSeen(place, box)) : places

const UNSEEN = { duration: 0, opacity: 0 }
const SEEN = { duration: 0, opacity: 1 }

/** A fading layer outside a fade. What came stays seen: a tile draws a marker either there or in its layer for good,
 *  by the data it was laid out with, so each tile swaps in one frame and the tiles need not arrive together. */
export const RESTING = { fresh: SEEN, gone: UNSEEN }

/** The opacity of the layer that takes the sets of turn `of`, and how long it takes to get there. */
export function opacityOf({ stage, turn }: Fading, part: 'fresh' | 'gone', of: 0 | 1) {
  if (turn !== of || stage === 'done') return RESTING[part]
  if (stage === 'ready') return part === 'gone' ? SEEN : UNSEEN
  return { duration: FADE_MS, opacity: part === 'fresh' ? 1 : 0 }
}
