import { areaQueue } from '@grnyte/shared/entities/guidebook/area/queue'
import { areaActionSchema } from '@grnyte/shared/entities/guidebook/area/schema'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { rule } from '../../../auth/ui/rule'
import { saveQueued, type Saved, type SavingForm } from '../../../forms/actions/saveQueued'
import type { EditSave } from '../../../forms/edit/edited'
import { rowRef } from '../../../forms/row/rowRef'
import { areaRow } from './editedArea'

export const checkName = rule(areaActionSchema.shape.name, 'name')

/** Saves the fields of an area that `was` names, offline too. */
export async function saveArea(
  db: AbstractPowerSyncDatabase,
  { account, id, values, was }: EditSave,
  form: SavingForm,
): Promise<Saved> {
  if (Object.keys(was).length === 0) return { waiting: false }
  const refusal = checkName(values.name)
  if (refusal != null) return { refusal }
  const row = await areaRow(db, id)
  if (row == null) return { refusal: { code: 'areas_notFound' } }
  const { description, name } = values
  const args = {
    description,
    id: rowRef(row),
    name,
    parentFk: row.parentFk?.toString(),
    regionFk: String(row.regionFk),
    was,
  }
  return saveQueued(db, { account, args, entry: areaQueue, name: 'areas.update' }, form)
}
