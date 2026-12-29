import { ascentQueue } from '@grnyte/shared/entities/logbook/ascent/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { saveQueued, type Saved, type SavingForm } from '../../../forms/actions/saveQueued'
import { readAscentRoute } from './ascentRoute'
import type { AscentEdit } from './editedAscent'

/** What the form holds. A new ascent has no type until one is chosen. */
export type AscentValues = Omit<AscentEdit, 'type'> & Partial<Pick<AscentEdit, 'type'>>

/** Logs a new ascent, offline too. The same `uuid` sent again stays one ascent. */
export async function logAscent(
  db: AbstractPowerSyncDatabase,
  {
    account,
    routeId,
    uuid,
    values: { dateTime, gradeFk, humidity, notes, rating, temperature, type },
  }: {
    account: string
    routeId: string
    uuid: string
    values: AscentEdit
  },
  form: SavingForm,
): Promise<Saved> {
  // Deleted by someone else since the form opened.
  if ((await readAscentRoute(db, routeId)) == null) return { refusal: { code: 'routes_notFound' } }
  const args = {
    dateTime,
    gradeFk: gradeFk?.toString(),
    humidity: humidity?.toString(),
    notes: notes.trim() || undefined,
    rating: rating?.toString(),
    routeId,
    temperature: temperature?.toString(),
    type,
    uuid,
  }
  return saveQueued(db, { account, args, entry: ascentQueue, name: 'ascents.create' }, form)
}
