import type { Refusal } from '@grnyte/shared/queue/queue'
import type { Reason } from '../refused/reason'

/** A refused create as its form opens it. Saved under the same `uuid` it stays one row. */
export interface RefusedNew<Values> {
  reason: Reason
  refusal: Refusal
  uuid: string
  values: Values
}

/** What the form opens with: the refused values, else `empty`. */
export const openedWith = <Values>(empty: Values, refused: Pick<RefusedNew<Values>, 'values'> | undefined): Values =>
  refused?.values ?? empty

/** Whether leaving would lose something: a field differs from what the form opened with. */
export const typed = <Values extends object>(opened: Values, changes: Partial<Values>) =>
  Object.entries(changes).some(([name, value]) => value !== opened[name as keyof Values])
