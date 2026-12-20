import * as z from '$lib/components/forms/validation/zod'
import { escapeLikeTerm } from '$lib/sync/zero/query/filters'
import { authenticatedUserCan, relatedRegion } from '$lib/sync/zero/query/permissions'
import { zql } from '$lib/sync/zero/zql-schema.gen'
import { defineQuery } from '@rocicorp/zero'

export const usersQueryDefs = {
  currentUser: defineQuery(
    z.undefined(),
    authenticatedUserCan(({ ctx }) => zql.users.where('authUserFk', ctx.authUserId).related('userSettings').one()),
  ),
  currentUserRole: defineQuery(
    z.undefined(),
    authenticatedUserCan(({ ctx }) => zql.userRoles.where('authUserFk', ctx.authUserId).one()),
  ),
  listUsers: defineQuery(
    z.object({
      content: z.optional(z.string()),
      // Narrow to specific users. Unlike `usersByIds` this stays inside the
      // region scope below, so it is safe to resolve an id that came off a URL.
      ids: z.optional(z.array(z.number())),
      limit: z.optional(z.number()),
      // Users who are active members of any of these regions (a global search
      // spans every region the signed-in user belongs to). Empty = match none.
      regionFks: z.array(z.number()),
    }),
    authenticatedUserCan(({ args, ctx }) => {
      const r = relatedRegion(ctx)

      let q = zql.users
        .whereExists('regionMemberships', (membership) =>
          r(membership).where('regionFk', 'IN', args.regionFks).where('isActive', true),
        )
        // The matching memberships come back too, so the caller can label each
        // user with its region(s) when the search spans more than one.
        .related('regionMemberships', (membership) =>
          r(membership).where('regionFk', 'IN', args.regionFks).where('isActive', true),
        )
        .orderBy('username', 'asc')

      if (args.content != null) {
        q = q.where('username', 'ILIKE', `%${escapeLikeTerm(args.content)}%`)
      }

      if (args.ids != null) {
        q = q.where('id', 'IN', args.ids)
      }

      if (args.limit != null) {
        q = q.limit(args.limit)
      }

      return q
    }),
  ),

  // A fresh hash per connection, so Zero cannot report it complete from a previous session's state:
  // it completes only once the server answers, i.e. once this connection has caught up.
  syncBarrier: defineQuery(
    z.object({ nonce: z.string() }),
    authenticatedUserCan(({ ctx }) => zql.users.where('authUserFk', ctx.authUserId).one()),
  ),

  /**
   * Render-resolver for `!users:id!` tokens: resolve explicit ids already
   * embedded in stored content → `username`. Looking up known ids is not an
   * enumeration vector, so `authenticatedUserCan` is sufficient.
   */
  usersByIds: defineQuery(
    z.object({ id: z.array(z.number()) }),
    authenticatedUserCan(({ args }) => zql.users.where('id', 'IN', args.id)),
  ),
}
