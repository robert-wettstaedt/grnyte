import { writeUserSettings } from '$lib/entities/membership/user/write/settings.server'
import { pinnedTx } from '$lib/infra/db/connection/pinned.server'
import type * as schema from '$lib/infra/db/schema/schema'
import { notifications } from '$lib/infra/db/schema/schema'
import { QUEUE_ONLY } from '@grnyte/shared/push/sourceType'
import { and, count, inArray, isNull, notInArray, sql, type AnyColumn } from 'drizzle-orm'
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js'

/** A timestamp column cut to a JS Date's precision, so it compares equal to the value read from it. */
export const toMs = (column: AnyColumn) => sql`date_trunc('milliseconds', ${column})`

/**
 * Starts a person's digests now, for their first browser or app installation: the digest counts what
 * is above either mark, so an old or missing one would announce the whole backlog. The database's
 * clock, which is the one `events.created_at` is written with.
 */
export async function startDigestsNow(
  db: PostgresJsDatabase<typeof schema>,
  user: { authUserFk: string; id: number },
): Promise<void> {
  // Through the shared writer, which creates a settings row that does not exist yet.
  await writeUserSettings(db, user, { pushedUpToEventAt: sql`now()`, seenUpToEventAt: sql`now()` })
}

/** Unread inbox rows per person, which is what the app badge shows. Counted here so the service
 *  worker can set it from the payload rather than from however many OS notifications survive. */
export async function unreadCounts(userFks: readonly number[]): Promise<Map<number, number>> {
  const ids = [...new Set(userFks)]
  if (ids.length === 0) {
    return new Map()
  }

  const rows = await pinnedTx((tx) =>
    tx
      .select({ total: count(), userFk: notifications.userFk })
      .from(notifications)
      .where(
        and(
          inArray(notifications.userFk, ids),
          isNull(notifications.readAt),
          // Never the queue-only pair. They are unread between being written and being sent, and
          // counting them would put a number on the home-screen icon for a row the inbox cannot show
          // and the reader can therefore never clear. The same exclusion is in the inbox query, so
          // the badge the app draws and the badge the payload carries count the same rows.
          notInArray(notifications.sourceType, [...QUEUE_ONLY]),
        ),
      )
      .groupBy(notifications.userFk),
  )

  return new Map(rows.map((row) => [row.userFk, row.total]))
}
