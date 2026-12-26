import type { RegionAccess } from '@grnyte/shared/entities/membership/region/permissions'
import { isImperialRegion } from '@grnyte/shared/i18n/units'

/** The signed-in person as a screen's rules read them. */
export interface Reader {
  /** Their active memberships with what each role grants. */
  access: RegionAccess[]
  /** `undefined` until their profile has arrived. */
  id: number | undefined
  /** °F and miles in place of °C and kilometres. */
  imperial: boolean
}

export interface ReaderRecord {
  nid: number
  unit_system: null | string
}

/** The person of account ?1. */
export const READER_SQL = `select u.nid, s.unit_system from users u
  left join user_settings s on s.auth_user_fk = u.auth_user_fk where u.auth_user_fk = ?`

/** One row per permission of each active membership of account ?1. */
export const ACCESS_SQL = `select m.region_fk, p.permission from region_members m
  join role_permissions p on p.role = m.role where m.auth_user_fk = ? and m.is_active = 1`

export function toReader(
  record: ReaderRecord | undefined,
  grants: readonly { permission: string; region_fk: number }[],
  phoneRegion: string | undefined,
): Reader {
  const regions = [...new Set(grants.map(({ region_fk }) => region_fk))]
  return {
    access: regions.map((regionFk) => ({
      permissions: grants.filter(({ region_fk }) => region_fk === regionFk).map(({ permission }) => permission),
      regionFk,
    })),
    id: record?.nid,
    imperial: record?.unit_system == null ? isImperialRegion(phoneRegion) : record.unit_system === 'imperial',
  }
}
