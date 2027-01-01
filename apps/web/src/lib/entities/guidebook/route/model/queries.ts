import * as z from '$lib/components/forms/validation/zod'
import { applyTextFilters, escapeLikeTerm } from '$lib/sync/zero/query/filters'
import { regionMemberCan, relatedRegion } from '$lib/sync/zero/query/permissions'
import type { Schema } from '$lib/sync/zero/zql-schema'
import { zql } from '$lib/sync/zero/zql-schema.gen'
import { areaToken } from '@grnyte/shared/entities/guidebook/area/areaIds'
import { defineQuery, type Query } from '@rocicorp/zero'

/** The filter keys `listRoutes` and `listRoutesForMap` share, spread into both query schemas. */
const routeFilterShape = {
  areaId: z.nullish(z.number()),
  content: z.optional(z.string()),
  firstAscensionists: z.optional(z.array(z.number())),
  hasBeta: z.optional(z.boolean()),
  hasTopo: z.optional(z.boolean()),
  maxGrade: z.optional(z.number()),
  minGrade: z.optional(z.number()),
  minRating: z.optional(z.number()),
  references: z.optional(z.string()),
  regionFk: z.optional(z.number()),
  tags: z.optional(z.array(z.string())),
}

type RouteFilterArgs = z.infer<z.ZodMiniObject<typeof routeFilterShape>>

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- generic over any related-tree shape; the filters below never read it
type RoutesQuery = Query<'routes', Schema, any>

/**
 * The grade/rating/tag/text/backlink filters shared by `listRoutes` and
 * `listRoutesForMap`. Kept in one place so a filter change can't land on the
 * full list but silently miss the map (they must stay in lockstep).
 */
function applyRouteFilters<Q extends RoutesQuery>(
  query: Q,
  args: RouteFilterArgs,
  r: ReturnType<typeof relatedRegion>,
): Q {
  let q: RoutesQuery = query

  if (args.regionFk != null) {
    q = q.where('regionFk', args.regionFk)
  }

  if (args.areaId != null) {
    q = q.where('areaIds', 'ILIKE', `%${areaToken(args.areaId)}%`)
  }

  // Filters run on the community grade/rating, the values every list displays.
  if (args.minGrade != null) {
    q = q.where('userGradeFk', '>=', args.minGrade)
  }
  if (args.maxGrade != null) {
    q = q.where('userGradeFk', '<=', args.maxGrade)
  }

  if (args.minRating != null) {
    q = q.where('userRating', '>=', args.minRating)
  }

  if (args.tags != null && args.tags.length > 0) {
    q = q.whereExists('tags', (q) => r(q).where('tagFk', 'IN', args.tags!))
  }

  if (args.firstAscensionists != null && args.firstAscensionists.length > 0) {
    q = q.whereExists('firstAscents', (q) => r(q).where('firstAscensionistFk', 'IN', args.firstAscensionists!))
  }

  if (args.hasTopo) {
    q = q.whereExists('topoRoutes', r)
  }

  if (args.hasBeta) {
    q = q.where(({ exists, or }) =>
      or(
        exists('files', (f) => r(f).where('bunnyStreamFk', 'IS NOT', null)),
        exists('ascents', (a) =>
          r(a)
            .where('deletedAt', 'IS', null)
            .whereExists('files', (f) => r(f).where('bunnyStreamFk', 'IS NOT', null)),
        ),
      ),
    )
  }

  q = applyTextFilters(q, args)

  return q as Q
}

export const routesQueryDefs = {
  listRoutes: defineQuery(
    z.object({
      ...routeFilterShape,
      // Names starting with this, so a search can fetch exact and prefix hits that a capped
      // contains-match would crowd out.
      namePrefix: z.optional(z.string()),
      pageSize: z.optional(z.number()),
      routeId: z.optional(z.union([z.number(), z.array(z.number())])),
      sort: z.optional(z.enum(['rating', 'grade', 'firstAscentYear', 'createdAt', 'name'])),
      sortOrder: z.optional(z.enum(['asc', 'desc'])),
    }),
    regionMemberCan(({ args, ctx }) => {
      const r = relatedRegion(ctx)

      let q = zql.routes
        .where('deletedAt', 'IS', null)
        .related('tags', r)
        .related('firstAscents', (q) => r(q).related('firstAscensionist', r))
        .related('block', (q) => r(q).related('area', r))
        .related('topoRoutes', (q) => r(q).related('topo', (q) => r(q).related('file', r)))

      if (args.routeId != null) {
        if (Array.isArray(args.routeId)) {
          q = q.where('id', 'IN', args.routeId)
        } else {
          q = q.where('id', args.routeId)
        }
      }

      q = applyRouteFilters(q, args, r)

      if (args.namePrefix != null) {
        q = q.where('name', 'ILIKE', `${escapeLikeTerm(args.namePrefix)}%`)
      }

      if (args.sortOrder != null && args.sort != null) {
        q = q.orderBy(
          args.sort === 'grade' ? 'userGradeFk' : args.sort === 'rating' ? 'userRating' : args.sort,
          args.sortOrder,
        )

        switch (args.sort) {
          case 'rating':
            q = q.orderBy('userGradeFk', 'asc')
            break

          case 'grade':
            q = q.orderBy('userRating', 'desc')
            break
        }

        q = q.orderBy('id', 'asc')
      }

      if (args.pageSize != null) {
        q = q.limit(args.pageSize)
      }

      return q
    }),
  ),
  /**
   * The map's route list: one bare row per route (no related trees). The /explore map and its
   * Filter only read `id`/`blockFk`/`gradeFk`, while `listRoutes` materializes tags, first ascents,
   * block+area and topo+file for every route, dominating the cold-load sync and Zero's IVM work.
   * Filters still apply server-side via `whereExists`, which doesn't sync the related rows.
   */
  listRoutesForMap: defineQuery(
    z.object({ ...routeFilterShape, pageSize: z.optional(z.number()) }),
    regionMemberCan(({ args, ctx }) => {
      const r = relatedRegion(ctx)
      const q = applyRouteFilters(zql.routes.where('deletedAt', 'IS', null), args, r)

      // No caller passes one any more; it stays for a release because tabs opened before it still send it.
      return args.pageSize == null ? q : q.limit(args.pageSize)
    }),
  ),
}
