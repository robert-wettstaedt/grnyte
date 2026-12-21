import { formError } from '$lib/components/forms/validation/schemas'
import type { Tx } from '$lib/infra/db/connection/pinned.server'
import { areas, blocks, routes } from '$lib/infra/db/schema/schema'
import { requireRow } from '$lib/infra/remote/access/require.server'
import { asCaller, defineServerMutator } from '$lib/sync/write/serverMutator.server'
import { canReadRegion } from '@grnyte/shared/entities/membership/region/permissions'
import { and, eq, isNull } from 'drizzle-orm'
import { forecastRefreshSchema, type ForecastRefresh } from '../model/dto'
import type { Place } from '../refresh/guard.server'
import { refreshForecast } from '../refresh/refresh.server'

const NOT_FOUND = {
  area: formError('areas_notFound'),
  block: formError('blocks_notFound'),
  route: formError('routes_notFound'),
}

/** The area or block whose forecast the page shows: a route's is its block's. */
async function findPlace(db: Tx, { id, kind }: ForecastRefresh): Promise<Place | undefined> {
  if (kind === 'route') {
    const [route] = await db
      .select({ id: routes.blockFk, regionFk: routes.regionFk })
      .from(routes)
      .where(and(eq(routes.id, id), isNull(routes.deletedAt)))
    return route && { ...route, kind: 'block' }
  }
  const table = kind === 'area' ? areas : blocks
  const [row] = await db
    .select({ id: table.id, regionFk: table.regionFk })
    .from(table)
    .where(and(eq(table.id, id), isNull(table.deletedAt)))
  return row && { ...row, kind }
}

export const forecastServerMutatorDefs = {
  forecast: {
    refresh: defineServerMutator(forecastRefreshSchema, async ({ args, ctx, tx }) => {
      const place = await asCaller(tx, ctx, (db) =>
        requireRow(
          () => findPlace(db, args),
          (row) => canReadRegion(ctx.userRegions, row.regionFk),
          NOT_FOUND[args.kind],
        ),
      )
      ctx.afterCommit(() => refreshForecast(place, args.detail))
    }),
  },
}
