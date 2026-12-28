import { blockQueue } from '@grnyte/shared/entities/guidebook/block/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { saveQueued, type Saved, type SavingForm } from '../../../forms/actions/saveQueued'
import type { EditSave } from '../../../forms/edit/edited'
import { rowRef } from '../../../forms/row/rowRef'
import { blockRow } from './editedBlock'

/** Saves the fields of a block that `was` names, offline too. The location goes whole: without coordinates it is removed. */
export async function saveBlock(
  db: AbstractPowerSyncDatabase,
  { account, id, values: { description, name, pin }, was }: EditSave,
  form: SavingForm,
): Promise<Saved> {
  if (Object.keys(was).length === 0) return { waiting: false }
  const row = await blockRow(db, id)
  if (row == null) return { refusal: { code: 'blocks_notFound' } }
  const spot = 'pin' in was &&
    pin != null && { estimated: pin.estimated ? 'true' : undefined, lat: String(pin.lat), long: String(pin.long) }
  const args = { ...spot, areaId: String(row.areaFk), description, id: rowRef(row), name, was }
  return saveQueued(db, { account, args, entry: blockQueue, name: 'blocks.update' }, form)
}
