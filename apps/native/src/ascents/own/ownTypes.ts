import { ascentStatusByRoute } from '@grnyte/shared/entities/logbook/ascent/summary/status'
import { typeOf } from '../ascent'
import type { AscentType } from '../types'

/** The reader's ascents, by the account's id. */
export const OWN_ASCENTS_SQL = `select id, route_fk as routeFk, type from ascents
  where created_by = (select nid from users where auth_user_fk = ?1)`

export interface OwnAscent {
  id: string
  routeFk: number
  type: string
}

/** The reader's best ascent of each route, by the route's id. */
export const ownTypesOf = (ascents: readonly OwnAscent[]): ReadonlyMap<number, AscentType> =>
  ascentStatusByRoute(ascents.map(({ routeFk, type }) => ({ routeFk, type: typeOf(type) })))
