import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { keptRefusal } from '../../../forms/refused/keptRefusal'
import { reasonOf } from '../../../forms/refused/reason'
import { withRefused } from '../../../forms/refused/withRefused'
import { readAscentRoute } from './ascentRoute'
import { FIELDS, readEditedAscent } from './editedAscent'
import { refusedAscent, writeOf } from './refusedAscent'

/** Reads the route of a new ascent, and the refused ascent that the form opens with. `restore`: the refusal's id. */
export const readNewAscent = (restore: string | undefined) => async (db: AbstractPowerSyncDatabase, key: string) => {
  const route = await readAscentRoute(db, key)
  if (route == null) return null
  const refusal = restore == null ? undefined : await keptRefusal(db, restore, 'ascents.create')
  return { refused: refusal && { ...refusedAscent(refusal), reason: reasonOf(refusal, FIELDS), refusal }, route }
}

/** Reads an ascent, and its refused edit that the form opens with: the one named by `restore`, else the first. */
export const readAscentEdit = (restore: string | undefined) =>
  withRefused(readEditedAscent, { name: 'ascents.update', restore, valuesOf: ({ values }) => values, writeOf })
