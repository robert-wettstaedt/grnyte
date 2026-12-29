import { ascentEditQueue } from '@grnyte/shared/entities/logbook/ascent/queue'
import { wasOf } from '@grnyte/shared/forms/was'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { saveQueued, type Saved, type SavingForm } from '../../../forms/actions/saveQueued'
import { rowRef } from '../../../forms/row/rowRef'
import { ascentRow, FIELDS, type AscentEdit } from './editedAscent'

interface AscentSave {
  account: string
  id: string
  values: AscentEdit
  was: Partial<AscentEdit>
}

/** What the form replaces: the fields it changed, with the values it opened with. */
export const replaced = (seed: AscentEdit, values: AscentEdit): Partial<AscentEdit> => wasOf(seed, values, FIELDS)

/** Saves the fields of an ascent that `was` names, offline too. */
export async function saveAscent(
  db: AbstractPowerSyncDatabase,
  { account, id, values, was }: AscentSave,
  form: SavingForm,
): Promise<Saved> {
  if (Object.keys(was).length === 0) return { waiting: false }
  const row = await ascentRow(db, id)
  if (row == null) return { refusal: { code: 'ascents_notFound' } }
  const args = {
    // The schema asks for the date, the type and the route in every edit. The rest only where it changed: a stored
    // value may be outside of what it takes.
    dateTime: values.dateTime,
    gradeFk: 'gradeFk' in was ? values.gradeFk?.toString() : undefined,
    humidity: 'humidity' in was ? values.humidity?.toString() : undefined,
    id: rowRef(row),
    notes: 'notes' in was ? values.notes.trim() : undefined,
    rating: 'rating' in was ? values.rating?.toString() : undefined,
    routeId: String(row.routeFk),
    temperature: 'temperature' in was ? values.temperature?.toString() : undefined,
    type: values.type,
    was,
  }
  return saveQueued(db, { account, args, entry: ascentEditQueue, name: 'ascents.update' }, form)
}
