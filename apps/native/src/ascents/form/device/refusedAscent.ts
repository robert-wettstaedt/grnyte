import type { RefusedWrite } from '@grnyte/shared/forms/was'
import type { Refusal } from '@grnyte/shared/queue/queue'
import { queuedNumber } from '../../../forms/fields/number/numberText'
import type { AscentType } from '../../types'
import type { AscentEdit } from './editedAscent'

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

const valuesOf = ({ dateTime, gradeFk, humidity, notes, rating, temperature, type }: Args): AscentEdit => ({
  dateTime,
  gradeFk: queuedNumber(gradeFk),
  humidity: queuedNumber(humidity),
  notes: notes ?? '',
  rating: queuedNumber(rating),
  temperature: queuedNumber(temperature),
  type,
})

/** A refused new ascent as its form holds it. Saved under the same `uuid` it stays one ascent. */
export function refusedAscent({ args }: Pick<Refusal, 'args'>): { uuid: string; values: AscentEdit } {
  const queued = JSON.parse(args) as Args & { uuid: string }
  return { uuid: queued.uuid, values: valuesOf(queued) }
}

/** A queued edit of an ascent as its form holds it. */
export const writeOf = (args: Args): RefusedWrite => ({ ...valuesOf(args), was: args.was })
