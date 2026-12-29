import type { Refusal } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { keptEdit, keptRefusal } from '../../../forms/refused/keptRefusal'
import { reasonOf } from '../../../forms/refused/reason'
import { readAscentRoute } from './ascentRoute'
import { readEditedAscent, type AscentEdit } from './editedAscent'
import { refusedAscent, refusedEdit } from './refusedAscent'

/** The fields of the form, by the server's names. */
const FIELDS: (keyof AscentEdit)[] = ['dateTime', 'gradeFk', 'notes', 'rating', 'type']

const whyOf = (refusal: Refusal) => ({ reason: reasonOf(refusal, FIELDS), refusal })

/** Reads the route of a new ascent, and the refused ascent that the form opens with. `restore`: the refusal's id. */
export const readNewAscent = (restore: string | undefined) => async (db: AbstractPowerSyncDatabase, key: string) => {
  const route = await readAscentRoute(db, key)
  if (route == null) return null
  const refusal = restore == null ? undefined : await keptRefusal(db, restore, 'ascents.create')
  return { refused: refusal && { ...refusedAscent(refusal), ...whyOf(refusal) }, route }
}

/** Reads an ascent, and its refused edit that the form opens with: the one named by `restore`, else the first. */
export const readAscentEdit =
  (restore: string | undefined) => async (db: AbstractPowerSyncDatabase, key: string, online: boolean) => {
    const ascent = await readEditedAscent(db, key, online)
    if (ascent == null) return ascent
    const refusal = await keptEdit(db, 'ascents.update', ascent, restore)
    return { ...ascent, refused: refusal && { form: refusedEdit(ascent, refusal), ...whyOf(refusal) } }
  }
