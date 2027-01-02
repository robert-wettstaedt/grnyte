import { areaCreateQueue } from '@grnyte/shared/entities/guidebook/area/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { saveQueued, type Saved, type SavingForm } from '../../../../forms/actions/saveQueued'
import { readRefused } from '../../../../forms/add/readRefused'
import { rowRef } from '../../../../forms/row/rowRef'
import { markerKey } from '../../../../map/markers/places/places'
import { areaRow } from '../../device/editedArea'
import { checkName } from '../../device/saveArea'

/** What the form holds of a new area. `regionFk`: the one chosen, for an area at the top. */
export interface NewArea {
  description: string
  name: string
  regionFk: number | undefined
}

export const EMPTY: NewArea = { description: '', name: '', regionFk: undefined }

interface Create {
  account: string
  /** The parent as the form was opened with it, by its number or uuid. None for an area at the top. */
  parent: string | undefined
  /** The parent's region, or the one chosen. */
  regionFk: number | undefined
  uuid: string
  values: Pick<NewArea, 'description' | 'name'>
}

/** Adds an area, offline too. The same `uuid` sent again stays one area. */
export async function createArea(
  db: AbstractPowerSyncDatabase,
  { account, parent, regionFk, uuid, values: { description, name } }: Create,
  form: SavingForm,
): Promise<Saved> {
  const refusal = checkName(name)
  if (refusal != null) return { refusal }
  if (regionFk == null) return { refusal: { code: 'areas_regionRequired', field: 'regionFk' } }
  // Read again: the parent can be uploaded or deleted since the form opened.
  const row = parent == null ? undefined : await areaRow(db, parent)
  if (row === null) return { refusal: { code: 'areas_notFound' } }
  const args = { description, name, parentFk: row == null ? '' : rowRef(row), regionFk: String(regionFk), uuid }
  return saveQueued(db, { account, args, entry: areaCreateQueue, name: 'areas.create' }, form)
}

/** The refused new area that the form opens with. `restore`: the refusal's id. */
export const readRefusedArea = (db: AbstractPowerSyncDatabase, restore: string | undefined) =>
  readRefused<NewArea>(db, restore, {
    fields: Object.keys(EMPTY),
    name: 'areas.create',
    parse: ({ args }) => {
      const { description, name, regionFk, uuid } = JSON.parse(args) as {
        description?: string
        name: string
        regionFk: string
        uuid: string
      }
      return { uuid, values: { description: description ?? '', name, regionFk: Number(regionFk) } }
    },
  })

/** Reads the parent of a new area, and the refused area that the form opens with. `top`: the area has no parent. */
export const readNewArea =
  (restore: string | undefined, top: boolean) => async (db: AbstractPowerSyncDatabase, key: string) => {
    const parent = top ? undefined : await areaRow(db, key)
    return parent === null ? null : { parent, refused: await readRefusedArea(db, restore) }
  }

/** The place of the area made under `uuid`, while the device has it. */
export async function madeArea(db: AbstractPowerSyncDatabase, uuid: string) {
  const row = await areaRow(db, uuid)
  return row == null ? undefined : markerKey('area', row.nid)
}
