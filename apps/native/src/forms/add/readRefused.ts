import type { Refusal } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { keptRefusal } from '../refused/keptRefusal'
import { reasonOf } from '../refused/reason'
import type { RefusedNew } from './newForm'

/** The refused create `name` that a form opens with. `restore`: the refusal's id. `parse`: its args as the form's values. */
export async function readRefused<Values>(
  db: AbstractPowerSyncDatabase,
  restore: string | undefined,
  {
    fields,
    name,
    parse,
  }: { fields: string[]; name: string; parse: (refusal: Refusal) => Pick<RefusedNew<Values>, 'uuid' | 'values'> },
): Promise<RefusedNew<Values> | undefined> {
  const refusal = restore == null ? undefined : await keptRefusal(db, restore, name)
  return refusal && { ...parse(refusal), reason: reasonOf(refusal, fields), refusal }
}
