import { areaQueue } from '@grnyte/shared/entities/guidebook/area/queue'
import { areaActionSchema } from '@grnyte/shared/entities/guidebook/area/schema'
import { wasOf } from '@grnyte/shared/forms/was'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { rule } from '../../../auth/ui/rule'
import { saveQueued, type Saved, type SavingForm } from '../../../forms/actions/saveQueued'
import { rowRef } from '../../../forms/row/rowRef'
import { areaRow } from './editedArea'

export interface AreaValues {
  description: string
  name: string
}

export const checkName = rule(areaActionSchema.shape.name, 'name')

/** What the form replaces: the fields it changed, with the values it opened with. */
export const replaced = (seed: AreaValues, values: AreaValues) => wasOf(seed, values, ['description', 'name'])

/** Saves an edited area, offline too. `seed`: what the form opened with. */
export async function saveArea(
  db: AbstractPowerSyncDatabase,
  { account, id, seed, values }: { account: string; id: string; seed: AreaValues; values: AreaValues },
  form: SavingForm,
): Promise<Saved> {
  const was = replaced(seed, values)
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
