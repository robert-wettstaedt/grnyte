import { sortByName } from '@grnyte/shared/i18n/collator'
import { m } from '../paraglide/messages'
import { roleLabel } from './role'

/** The account's active memberships. The name by a nested select: a left join scans on synced tables. */
export const REGIONS_SQL = `select m.region_fk as id, m.role,
    (select count(*) from regions g where g.nid = m.region_fk) as here,
    (select g.name from regions g where g.nid = m.region_fk) as name
  from region_members m where m.auth_user_fk = ? and m.is_active = 1`

export interface RegionItem {
  id: number
  /** Nothing until the region itself has arrived: a membership can come first. */
  name: string | undefined
  /** Nothing for a role this build does not know. */
  role: string | undefined
}

export interface RegionRow {
  /** Whether the region's own row is on the device. */
  here: number
  id: number
  name: null | string
  role: string
}

/** A region's name for reading, never empty. */
export const regionName = (name: null | string | undefined): string => name || m.common_unnamed()

/** The person's regions by name, as the PWA's settings list them. */
export const regionList = (rows: readonly RegionRow[], locale: string): RegionItem[] =>
  sortByName(
    rows.map(({ here, id, name, role }) => ({
      id,
      name: here > 0 ? regionName(name) : undefined,
      role: roleLabel(role),
    })),
    locale,
    ({ id }) => id,
  )
