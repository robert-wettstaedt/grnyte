import { isTheirs } from '@grnyte/shared/forms/conflicts'
import { wasOf } from '@grnyte/shared/forms/was'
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

/** What the form replaces: the fields it changed, with the values it opened with. */
export function replaced(seed: Edited, values: Edited): Partial<Edited> {
  const was = wasOf(seed, values, ['description', 'name'])
  return seed.pin === undefined || isTheirs(values.pin, seed.pin) ? was : { ...was, pin: seed.pin }
}
