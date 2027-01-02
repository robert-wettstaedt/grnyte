import type { SyncStatus } from '@powersync/common'
import { NOBODY } from '../../account/nobody'
import { SENT_ROUTES_SQL } from '../../map/explore/match/matches'
import { isOffline } from '../../sync/read/offline'

/** `arriving`: it may still come. `unavailable`: offline and it never came, or it cannot be read. */
export type NumberState = 'arriving' | 'known' | 'unavailable'
export type OwnNumbers = { hardest: null | number; person: null | number; sends: number }
/** A number to show, or why there is none. */
export type Shown<T> = Exclude<NumberState, 'known'> | { value: T }

/** Ascents and routes. */
const STREAMS = ['region_activity', 'guidebook']

/** A climber's `users.nid`, sends and hardest grade: grade ids run from easy to hard. The state is a parameter only
 *  so that a new one reads again: the rows a watch holds at the moment a stream reports synced are the older ones. */
export const OWN_NUMBERS_SQL = `select (select nid from users where auth_user_fk = ?1) as person,
  count(*) as sends, max(gradeFk) as hardest from (${SENT_ROUTES_SQL}) where ?2 is not null`

export const numbersParameters = (account: string, state: NumberState): string[] => [account, state]

/** What an answer from the server makes of the number held so far: a failed ask keeps it. */
export function afterAsk(held: Shown<number>, count: number | undefined): Shown<number> {
  if (count != null) return { value: count }
  return typeof held === 'object' ? held : 'unavailable'
}

/** The contributions to show. They are asked for by the person's own row, so without it they are as missing as the rest. */
export function askedOf(state: NumberState, person: number | undefined, held: Shown<number>, error?: Error) {
  return person == null && (state === 'unavailable' || error != null) ? 'unavailable' : held
}

/** The first row of the read, `undefined` while it is still the previous read's. A `null` grade: nothing sent has one.
 *  A failed read still holds the previous row, so its error counts first. */
export function shownOf(state: NumberState, row: OwnNumbers | undefined, error?: Error) {
  if (state === 'known' && error != null) return { hardest: 'unavailable', sends: 'unavailable' } as const
  if (state === 'known' && row != null) return { hardest: { value: row.hardest }, sends: { value: row.sends } }
  const missing = state === 'unavailable' ? state : 'arriving'
  return { hardest: missing, sends: missing } as const
}

/** Whether the device can answer for this account: for nobody, a climber who is still read, it is on its way. */
export const stateFor = (account: string, status: Parameters<typeof stateOf>[0]): NumberState =>
  account === NOBODY ? 'arriving' : stateOf(status)

/** Whether the device can answer. */
export function stateOf(status: Pick<SyncStatus, 'connected' | 'downloadError' | 'forStream'>): NumberState {
  const synced = STREAMS.every((name) => status.forStream({ name, parameters: null })?.subscription.hasSynced === true)
  if (synced) return 'known'
  return isOffline(status) ? 'unavailable' : 'arriving'
}
