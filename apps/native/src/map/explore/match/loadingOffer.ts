import type { PillOffer } from '../../../ui/pill/pill'

interface Progress {
  /** The matches are for the filter and the search asked for. */
  answered: boolean
  /** The result list lies over the map, and says itself that it searches. */
  covered: boolean
  /** The markers on the map are those it is to show. */
  drawn: boolean
  /** A filter was just applied or reset, and the map has not begun with it. */
  pressed: boolean
  /** The map has what it starts on, and its rows are on the device. */
  ready: boolean
}

const LOADING: PillOffer = { kind: 'syncing' }
const PRESSED: PillOffer = { kind: 'syncing', now: true }

/** What the map's screen puts in its pill while the map is behind what was asked of it. */
export function loadingOffer({ answered, covered, drawn, pressed, ready }: Progress): PillOffer | undefined {
  if (pressed) return PRESSED
  if (!ready) return LOADING
  return covered || (answered && drawn) ? undefined : LOADING
}
