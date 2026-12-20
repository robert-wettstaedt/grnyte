import * as z from '$lib/components/forms/validation/zod'
import { regionMemberCan, relatedRegion } from '$lib/sync/zero/query/permissions'
import { zql } from '$lib/sync/zero/zql-schema.gen'
import { defineQuery } from '@rocicorp/zero'

export const geolocationsQueryDefs = {
  parking: defineQuery(
    z.object({ id: z.number() }),
    regionMemberCan(({ args, ctx }) => {
      const r = relatedRegion(ctx)

      // Parking = a geolocation attached to an area. A block's location (blockFk set,
      // areaFk null) is not a parking, so exclude it: otherwise it would render as one.
      return zql.geolocations
        .where('id', args.id)
        .where('areaFk', 'IS NOT', null)
        .whereExists('area', (q) => r(q).where('deletedAt', 'IS', null))
        .related('area', (q) => r(q).related('parent', (q) => r(q).related('parent', r)))
        .one()
    }),
  ),
}
