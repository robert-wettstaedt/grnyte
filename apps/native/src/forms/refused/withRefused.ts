import type { Lists } from '@grnyte/shared/forms/takeOver'
import type { RefusedWrite } from '@grnyte/shared/forms/was'
import type { Refusal } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import type { Read } from '../row/useFormRow'
import { keptEdit } from './keptRefusal'
import { reasonOf, type Reason } from './reason'
import { restored, type Restored } from './restored'

/** A refused edit as its form opens it. */
export interface Refused<Values> {
  form: Restored<Values>
  reason: Reason
  refusal: Refusal
}

interface Form<Row, Values, Args> {
  lists?: Lists<Values>
  /** The write that saves the form. */
  name: string
  /** The id of the refusal to open. Without it, the first of the row. */
  restore: string | undefined
  valuesOf: (row: Row) => Values
  /** A queued write in the form's values, and so its `was`. */
  writeOf: (args: Args) => RefusedWrite
}

/** Reads a form's row together with its refused edit, which the form then opens with. */
export const withRefused =
  <Row extends { id: string; nid: number; pending: null | number }, Values extends Record<string, unknown>, Args>(
    read: Read<Row>,
    { lists, name, restore, valuesOf, writeOf }: Form<Row, Values, Args>,
  ) =>
  async (
    db: AbstractPowerSyncDatabase,
    key: string,
    online: boolean,
  ): Promise<null | (Row & { refused?: Refused<Values> }) | undefined> => {
    const row = await read(db, key, online)
    if (row == null) return row
    const refusal = await keptEdit(db, name, row, restore)
    if (refusal == null) return row
    const { args, conflicts, writes = [args] } = refusal
    const values = valuesOf(row)
    const queued = writes.map((write) => writeOf(JSON.parse(write) as Args))
    const form = restored({ pending: row.pending, values }, queued, conflicts, lists)
    return { ...row, refused: { form, reason: reasonOf(refusal, Object.keys(values)), refusal } }
  }
