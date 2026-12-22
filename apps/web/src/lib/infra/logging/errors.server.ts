import { getRequestEvent } from '$app/server'
import { requireLiveSession } from '$lib/auth/session/session.server'
import type * as z from '$lib/components/forms/validation/zod'
import { pinnedTx } from '$lib/infra/db/connection/pinned.server'
import { clientErrorLogs } from '$lib/infra/db/schema/schema'
import { requireAppAdmin } from '$lib/infra/remote/access/require.server'
import { desc, sql } from 'drizzle-orm'
import type { clientErrorSchema, ErrorLogGroup } from './dto'

// `bot/` and `bot;`, not bare `bot`: a real phone ships as "CUBOT".
export const CRAWLER_AGENT = /bot[/;]|spider|crawler|Google-Read-Aloud|HeadlessChrome/i

/**
 * The error log, grouped by message, for app admins. Grouping is the whole point: 200 rows
 * of one stack read as 200 problems. Identical stacks collapse; a different line number is a
 * different group, which is the honest answer anyway.
 */
export async function listErrorLogs(): Promise<ErrorLogGroup[]> {
  const { locals } = getRequestEvent()

  requireAppAdmin(locals.userPermissions)
  await requireLiveSession()

  const rows = await pinnedTx((tx) =>
    tx
      .select({
        count: sql<number>`count(*)::int`,
        error: clientErrorLogs.error,
        // A raw `sql` selection skips Drizzle's field mapping, so this arrives as whatever
        // postgres-js decoded it to (a string for timestamptz). `new Date` below takes either.
        lastSeen: sql<Date | string>`max(${clientErrorLogs.createdAt})`,
        // Filtered inside the aggregate: a server row has no pathname, and an all-null group comes
        // back from postgres-js as the STRING "NULL", which no null check on this side catches.
        paths: sql<
          string[]
        >`coalesce(array_agg(distinct ${clientErrorLogs.pathname}) filter (where ${clientErrorLogs.pathname} is not null), '{}')`,
        source: clientErrorLogs.source,
      })
      .from(clientErrorLogs)
      .groupBy(clientErrorLogs.error, clientErrorLogs.source)
      .orderBy(desc(sql`max(${clientErrorLogs.createdAt})`))
      // ponytail: newest 100 groups, no paging. Add paging when 100 distinct errors is a real day.
      .limit(100),
  )

  return rows.map((row) => ({
    ...row,
    error: row.error ?? '',
    lastSeen: new Date(row.lastSeen).getTime(),
    paths: row.paths,
  }))
}

// Open on purpose (errors happen logged-out). No insert policy, so the privileged client writes and
// `createdBy` comes from the session.
// ponytail: open endpoint with a capped payload; add rate-limiting if it gets abused.
export async function logClientError({ error, navigator, pathname }: z.output<typeof clientErrorSchema>) {
  const { locals } = getRequestEvent()

  const agent = (navigator as null | undefined | { userAgent?: unknown })?.userAgent
  if (typeof agent === 'string' && CRAWLER_AGENT.test(agent)) {
    return
  }

  await pinnedTx((tx) =>
    tx.insert(clientErrorLogs).values({
      createdBy: locals.user?.id ?? null,
      error,
      navigator: navigator ?? null,
      pathname: pathname ?? null,
    }),
  )
}
