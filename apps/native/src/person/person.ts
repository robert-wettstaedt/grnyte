import type { MissingState } from '../pages/missingNotice'
import { m } from '../paraglide/messages'
import { missing, type Read } from '../sync/read/missing'

/** A climber the device holds: the key of all profile reads, and the name. */
export const PERSON_SQL = 'select auth_user_fk as account, username as name from users where nid = ?'

export interface Person {
  account: string
  name: string
}

export interface PersonRecord {
  account: string
  name: null | string
}

/** The person, or why there is none. `synced`: the members have arrived, so who is missing is not on the device. */
export function personOf(
  row: PersonRecord | undefined,
  read: Read & { offline: boolean; synced: boolean },
): { person: Person } | { state: MissingState } {
  // The reader's own row comes before the members.
  if (row) return { person: { account: row.account, name: row.name ?? m.profile_unknown() } }
  const why = missing(read)
  return { state: why === 'gone' ? 'notFound' : why }
}
