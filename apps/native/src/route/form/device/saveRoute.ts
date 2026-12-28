import { routeQueue } from '@grnyte/shared/entities/guidebook/route/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { saveQueued, type Saved, type SavingForm } from '../../../forms/actions/saveQueued'
import { rowRef } from '../../../forms/row/rowRef'
import { routeRow } from './editedRoute'
import { only, texts, type RouteValues } from './values'

const FIRST_YEAR = 1900

interface RouteSave {
  account: string
  id: string
  values: RouteValues
  was: Partial<RouteValues>
}

/** Saves the fields of a route that `was` names, offline too. */
export async function saveRoute(
  db: AbstractPowerSyncDatabase,
  { account, id, values, was }: RouteSave,
  form: SavingForm,
): Promise<Saved> {
  if (Object.keys(was).length === 0) return { waiting: false }
  const year = values.firstAscentYear
  const max = new Date().getFullYear()
  if ('firstAscentYear' in was && year != null && (year < FIRST_YEAR || year > max)) {
    const params = { max: String(max), min: String(FIRST_YEAR) }
    return { refusal: { code: 'routes_form_faYearRange', field: 'firstAscentYear', params } }
  }
  const row = await routeRow(db, id)
  if (row == null) return { refusal: { code: 'routes_notFound' } }
  const args = {
    // Only what changed: the schema checks every value it gets, and an older route's may be outside of what it takes.
    ...only(texts(values), was),
    blockId: String(row.blockFk),
    id: rowRef(row),
    was: only(texts({ ...values, ...was }), was),
  }
  return saveQueued(db, { account, args, entry: routeQueue, name: 'routes.update' }, form)
}
