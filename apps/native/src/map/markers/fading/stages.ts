import type { Scheme } from '../layout/features'
import type { Place } from '../places/places'
import { changesOf, NO_CHANGES, type Changes } from './changes'

/** `ready`: laid out unseen. `moving`: fading. `handed`: also drawn by the layers for good. `done`: only by those. */
export const STAGES = ['ready', 'moving', 'handed', 'done'] as const
const FADE_MS = 200

export interface Fading extends Changes {
  /** The set before was still fading in: what it brought stays seen until its tiles are gone. */
  cut: boolean
  places: Place[]
  stage: (typeof STAGES)[number]
  /** Which of two layers takes this set. Taking turns, one set never shows with the opacity meant for the other. */
  turn: 0 | 1
}

/** Longer than a phone takes to lay out the tiles of a new set of places. */
const LAYOUT_MS = 120
export const LASTS = { handed: 3 * LAYOUT_MS, moving: FADE_MS, ready: LAYOUT_MS }

/** What to draw once the map holds `places`. The first set of all is there at once. */
export function begin(last: Fading | undefined, places: Place[], scheme: Scheme, zoom: number | undefined): Fading {
  if (last == null) return { ...NO_CHANGES, cut: false, places, stage: 'done', turn: 0 }
  if (last.places === places) return last
  const changes = zoom == null ? NO_CHANGES : changesOf(last.places, places, scheme, zoom)
  const same = changes.fresh.size + changes.gone.length === 0
  // Nothing in view changed: a fade that runs goes on.
  if (same && last.stage !== 'done') {
    const came = new Set([...last.came, ...changes.came])
    return { ...last, came, left: [...last.left, ...changes.left], places }
  }
  return {
    ...changes,
    cut: last.stage !== 'done',
    places,
    stage: same ? 'done' : 'ready',
    turn: last.turn === 0 ? 1 : 0,
  }
}

/** The layers that fade: two for each part, which take turns. Not one layer with a `symbol-sort-key`: with that, markers
 *  blink whenever their tiles are laid out again. */
export const TURNS = (['gone', 'fresh'] as const).flatMap((part) => ([0, 1] as const).map((of) => ({ of, part })))

/** The new set is laid out or fading: what comes is drawn by the fading layers alone. */
export const isWaiting = ({ stage }: Fading) => stage === 'ready' || stage === 'moving'

const UNSEEN = { duration: 0, opacity: 0 }
const SEEN = { duration: 0, opacity: 1 }

/** The opacity of the layer that takes the sets of turn `of`, and how long it takes to get there. */
export function opacityOf({ cut, stage, turn }: Fading, part: 'fresh' | 'gone', of: 0 | 1) {
  if (stage === 'done') return UNSEEN
  if (turn !== of) return part === 'fresh' && cut ? SEEN : UNSEEN
  if (stage === 'ready') return part === 'gone' ? SEEN : UNSEEN
  return { duration: FADE_MS, opacity: part === 'fresh' ? 1 : 0 }
}
