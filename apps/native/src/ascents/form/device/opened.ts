import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { readRefused } from '../../../forms/add/readRefused'
import { withRefused } from '../../../forms/refused/withRefused'
import { readAscentRoute } from './ascentRoute'
import { FIELDS, readEditedAscent } from './editedAscent'
import { refusedAscent, writeOf } from './refusedAscent'

/** Reads the route of a new ascent, and the refused ascent that the form opens with. `restore`: the refusal's id. */
export const readNewAscent = (restore: string | undefined) => async (db: AbstractPowerSyncDatabase, key: string) => {
  const route = await readAscentRoute(db, key)
  if (route == null) return null
  const refused = await readRefused(db, restore, { fields: FIELDS, name: 'ascents.create', parse: refusedAscent })
  return { refused, route }
}

/** Reads an ascent, and its refused edit that the form opens with: the one named by `restore`, else the first. */
export const readAscentEdit = (restore: string | undefined) =>
  withRefused(readEditedAscent, { name: 'ascents.update', restore, valuesOf: ({ values }) => values, writeOf })
