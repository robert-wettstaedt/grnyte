import type { RefusedWrite } from '@grnyte/shared/forms/was'
import type { Refusal } from '@grnyte/shared/queue/queue'
import { restored, type Restored } from '../../../forms/refused/restored'
import type { AscentType } from '../../types'
import type { AscentEdit, EditedAscent } from './editedAscent'

/** The args as `logAscent` and `saveAscent` queue them: numbers as text, and nothing for what is empty. */
interface Args {
  dateTime: string
  gradeFk?: string
  humidity?: string
  notes?: string
  rating?: string
  temperature?: string
  type: AscentType
  was?: RefusedWrite['was']
}

const number = (text: string | undefined) => (text ? Number(text) : null)

const valuesOf = ({ dateTime, gradeFk, humidity, notes, rating, temperature, type }: Args): AscentEdit => ({
  dateTime,
  gradeFk: number(gradeFk),
  humidity: number(humidity),
  notes: notes ?? '',
  rating: number(rating),
  temperature: number(temperature),
  type,
})

/** A refused new ascent as its form holds it. Saved under the same `uuid` it stays one ascent. */
export function refusedAscent({ args }: Pick<Refusal, 'args'>): { uuid: string; values: AscentEdit } {
  const queued = JSON.parse(args) as Args & { uuid: string }
  return { uuid: queued.uuid, values: valuesOf(queued) }
}

/** The refused edits of an ascent, as one, on the ascent as it is on the device. */
export const refusedEdit = (
  ascent: Pick<EditedAscent, 'pending' | 'values'>,
  { args, conflicts, writes = [args] }: Pick<Refusal, 'args' | 'conflicts' | 'writes'>,
): Restored<AscentEdit> =>
  restored(
    ascent,
    writes.map((write) => {
      const queued = JSON.parse(write) as Args
      return { ...valuesOf(queued), was: queued.was }
    }),
    conflicts,
  )
