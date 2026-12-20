import * as z from '$lib/components/forms/validation/zod'
import { regionMemberCan } from '$lib/sync/zero/query/permissions'
import { zql } from '$lib/sync/zero/zql-schema.gen'
import { defineQuery } from '@rocicorp/zero'

export const filesQueryDefs = {
  // A route's own media (topo photos, beta videos). Ascent media hangs off
  // listRouteAscents instead.
  listRouteFiles: defineQuery(
    z.object({ routeId: z.number() }),
    regionMemberCan(({ args }) => zql.files.where('routeFk', args.routeId).related('bunnyStream').related('author')),
  ),
}
