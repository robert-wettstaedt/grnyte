import { canEditAscent } from '@grnyte/shared/entities/logbook/ascent/permissions'
import type { RegionAccess } from '@grnyte/shared/entities/membership/region/permissions'
import { canReport } from '@grnyte/shared/entities/moderation/report/permissions'
import type { Ascent } from '../ascent'

export type AscentAction = 'delete' | 'edit' | 'report'

/** What the reader may do with an ascent: change their own, or any as a region admin, and report someone else's. */
export function ascentActions(
  access: readonly RegionAccess[],
  userId: number | undefined,
  ascent: Pick<Ascent, 'createdBy' | 'regionFk'>,
): AscentAction[] {
  if (canEditAscent(access, userId, ascent)) return ['edit', 'delete']
  return canReport(access, userId, { authorFk: ascent.createdBy, regionFk: ascent.regionFk }) ? ['report'] : []
}
