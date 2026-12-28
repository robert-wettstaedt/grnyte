import { wasOf } from '@grnyte/shared/forms/was'

/** What the form edits. A type: an interface does not fit `useConflicts`. */
export type Edited = {
  description: string
  name: string
}

/** What a save needs beside the database. `was`: the fields it writes, with the values they replace. */
export interface EditSave {
  account: string
  id: string
  values: Edited
  was: Partial<Edited>
}

/** What the form replaces: the fields it changed, with the values it opened with. */
export const replaced = (seed: Edited, values: Edited) => wasOf(seed, values, ['description', 'name'])
