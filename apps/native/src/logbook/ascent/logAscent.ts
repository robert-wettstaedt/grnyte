import { ascentQueue } from '@grnyte/shared/entities/logbook/ascent/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { saveQueued, type Saved, type SavingForm } from '../../forms/actions/saveQueued'
import type { AscentType } from '../../forms/fields/choice/ascentTypes'
import type { Stars } from '../../forms/fields/tapped/rating'
import { readAscentRoute } from './ascentRoute'

/** What the form holds. Only the type and the date are required. */
export interface AscentValues {
  date?: string
  gradeFk?: number
  notes: string
  rating?: Stars
  type?: AscentType
}

/** Logs a new ascent, offline too. The same `uuid` sent again stays one ascent. */
export async function logAscent(
  db: AbstractPowerSyncDatabase,
  {
    account,
    routeId,
    uuid,
    values: { date, gradeFk, notes, rating, type },
  }: {
    account: string
    routeId: string
    uuid: string
    values: AscentValues & Required<Pick<AscentValues, 'date' | 'type'>>
  },
  form: SavingForm,
): Promise<Saved> {
  // Deleted by someone else since the form opened.
  if ((await readAscentRoute(db, routeId)) == null) return { refusal: { code: 'routes_notFound' } }
  const args = {
    dateTime: date,
    gradeFk: gradeFk?.toString(),
    notes: notes.trim() || undefined,
    rating: rating?.toString(),
    routeId,
    type,
    uuid,
  }
  return saveQueued(db, { account, args, entry: ascentQueue, name: 'ascents.create' }, form)
}
