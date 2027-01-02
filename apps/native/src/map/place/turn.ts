import { isForm } from './surface'

/** What comes once the place's sheet has left: a page pushed over that one would be a modal. */
export type Aside = `/explore/${string}` | FormPath | MapSheet
/** A form that the place's sheet makes way for. */
export type FormPath = `/${string}/add` | `/${string}/edit` | `/${string}/move` | `/blocks/${number}/location`
export type MapSheet = '/map-credits' | '/map-filter' | '/map-layers'

/** One sheet at a time. iOS drops one that is asked for while another still slides away. So after one that the app itself
 *  closed the next waits for `settle`; one that a finger took away is gone by the time the app hears of it. */
export interface Turn {
  /** Whether the last sheet has finished coming up. */
  arrived: boolean
  /** The map's own sheet, the form or the page that is to come up. */
  aside?: Aside
  /** Whether the form that stands has gone already: a finger took it away. */
  ended?: boolean
  /** Whether one that the app closed still slides away. */
  leaving: boolean
  /** Whose sheet stands. */
  sheet?: 'form' | 'map' | 'place'
}

export const IDLE: Turn = { arrived: false, leaving: false }

/** Told what stands: whether the place's sheet is `up`, and the path, which names a form or the map's own. */
export function stand(turn: Turn, { os, path, up }: { os: string; path: string; up: boolean }): Turn {
  const sheet = up ? 'place' : isForm(path) ? 'form' : path.startsWith('/map-') ? 'map' : undefined
  const aside = path === turn.aside ? undefined : turn.aside
  if (sheet === turn.sheet && aside === turn.aside) return turn
  // One that went stays `arrived` until the next comes: whether its end is told once or twice hangs on it.
  return {
    ...turn,
    arrived: turn.arrived && (sheet == null || sheet === turn.sheet),
    aside,
    ended: false,
    // A form closes itself, so its path alone tells that it goes.
    leaving: turn.sheet === 'form' && sheet !== 'form' ? os === 'ios' && !turn.ended : turn.leaving,
    sheet,
  }
}

/** The app closes the one that stands. */
export const leave = (turn: Turn, os: string): Turn => ({ ...turn, leaving: os === 'ios' })

/** A sheet has finished moving. Closed while it still came up, one says so twice: its way out ends with the second. */
export const settle = (turn: Turn): Turn =>
  turn.arrived ? { ...turn, ended: turn.sheet === 'form', leaving: false } : { ...turn, arrived: true }

/** What was asked for, once it may come up. */
export const next = ({ aside, leaving, sheet }: Turn) => (sheet === 'place' || leaving ? undefined : aside)
