import type { RefusedWrite } from '@grnyte/shared/forms/was'
import type { Refusal } from '@grnyte/shared/queue/queue'
import type { Stars } from '../../../forms/fields/tapped/rating'
import { restored, type Restored } from '../../../forms/refused/restored'
import type { AscentType } from '../../types'
import type { AscentEdit, EditedAscent } from './editedAscent'
import type { AscentValues } from './logAscent'

/** The args as `logAscent` and `saveAscent` queue them: numbers as text, and nothing for what is empty. */
interface Args {
  dateTime: string
  gradeFk?: string
  notes?: string
  rating?: string
  type: AscentType
  was?: RefusedWrite['was']
}

const number = (text: string | undefined) => (text ? Number(text) : undefined)

/** A refused new ascent as its form holds it. Saved under the same `uuid` it stays one ascent. */
export function refusedAscent({ args }: Pick<Refusal, 'args'>): { uuid: string; values: AscentValues } {
  const { dateTime, gradeFk, notes, rating, type, uuid } = JSON.parse(args) as Args & { uuid: string }
  return {
    uuid,
    values: {
      date: dateTime,
      gradeFk: number(gradeFk),
      notes: notes ?? '',
      rating: number(rating) as Stars | undefined,
      type,
    },
  }
}

/** The refused edits of an ascent, as one, on the ascent as it is on the device. */
export const refusedEdit = (
  ascent: Pick<EditedAscent, 'pending' | 'values'>,
  { args, conflicts, writes = [args] }: Pick<Refusal, 'args' | 'conflicts' | 'writes'>,
): Restored<AscentEdit> =>
  restored(
    ascent,
    writes.map((write) => edited(JSON.parse(write) as Args)),
    conflicts,
  )

const edited = ({ dateTime, gradeFk, notes, rating, type, was }: Args): AscentEdit & RefusedWrite => ({
  dateTime,
  gradeFk: number(gradeFk) ?? null,
  notes: notes ?? '',
  rating: number(rating) ?? null,
  type,
  was,
})
