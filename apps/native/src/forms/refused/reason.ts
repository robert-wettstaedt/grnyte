import type { Refusal as RefusedWrite } from '@grnyte/shared/queue/queue'
import type { Refusal } from '../../auth/api'
import { reason } from '../../sync/refusal'

/** Why a write was refused, as the form that opens it shows it: at the field it names, or in the line above the fields. */
export interface Reason {
  at?: Refusal
  line?: string
}

/** `fields`: the names of the form's fields. Conflicts say it themselves. */
export function reasonOf(
  { conflicts, field, message: sent }: Pick<RefusedWrite, 'conflicts' | 'field' | 'message'>,
  fields: readonly string[],
): Reason {
  if (conflicts?.length) return {}
  const message = reason(sent)
  if (field == null || !fields.includes(field)) return { line: message }
  return { at: { code: 'refused', field, known: true, message } }
}
