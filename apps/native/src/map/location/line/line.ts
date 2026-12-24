import { haversineMetres } from '@grnyte/shared/geo/distance'
import type { Access, LastPosition } from '../read/useLocation'

export type Line = { kind: 'ask' | 'here' | 'none' } | { kind: 'away'; metres: number }

/** Within this many metres the reader is at the place. */
const HERE = 50

/** What a place's location line says. It never shows a distance from an approximate or an old position. */
export function lineOf(
  access: Access | undefined,
  last: LastPosition | undefined,
  spot: { lat: number; long: number },
): Line {
  if (access == null) return { kind: 'none' }
  if (!access.granted) return { kind: access.asked ? 'none' : 'ask' }
  if (access.approximate) return { kind: 'none' }
  if (last == null || last.old) return { kind: 'ask' }
  const metres = haversineMetres({ lat: last.at[1], long: last.at[0] }, spot)
  return metres < HERE ? { kind: 'here' } : { kind: 'away', metres }
}
