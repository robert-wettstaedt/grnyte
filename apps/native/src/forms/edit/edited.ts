import { isTheirs } from '@grnyte/shared/forms/conflicts'
import { wasOf, type RefusedWrite } from '@grnyte/shared/forms/was'
import type { StoredCoords } from '@grnyte/shared/geo/coords'

/** Where a block is, and whether that is a rough guess. */
export type Spot = StoredCoords

/** Builds every `Spot`: two are compared by their JSON, so the keys need one order. */
export const spotAt = (lat: number, long: number, estimated: boolean): Spot => ({ estimated, lat, long })

/** What the form edits. A type: an interface does not fit `useConflicts`. */
export type Edited = {
  description: string
  name: string
  /** A block's location, by the server's name for it. `null`: none. `undefined`: not known, or an area. */
  pin?: null | Spot
}

/** What a save needs beside the database. `was`: the fields it writes, with the values they replace. */
export interface EditSave {
  account: string
  id: string
  values: Edited
  was: Partial<Edited>
}

/** The args as `saveArea` and `saveBlock` queue them. */
interface Args {
  description: string
  /** Missing for "no". */
  estimated?: 'true'
  lat?: string
  long?: string
  name: string
  was: Partial<Edited>
}

/** A queued edit as the form holds it. Without coordinates it removed the location, if `was` names one. */
export const writeOf = ({ description, estimated, lat, long, name, was }: Args): RefusedWrite => ({
  description,
  name,
  pin: lat == null || long == null ? null : spotAt(Number(lat), Number(long), estimated === 'true'),
  was,
})

/** What the form replaces: the fields it changed, with the values it opened with. */
export function replaced(seed: Edited, values: Edited): Partial<Edited> {
  const was = wasOf(seed, values, ['description', 'name'])
  return seed.pin === undefined || isTheirs(values.pin, seed.pin) ? was : { ...was, pin: seed.pin }
}
