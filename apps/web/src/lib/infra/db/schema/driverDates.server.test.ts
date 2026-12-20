/** Drizzle replaces postgres.js's date parsers so its columns map dates themselves; the driver must keep honouring that. */
import 'dotenv/config'
import { db } from '$lib/infra/db/connection/db.server'
import { sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'

describe.skipIf(!process.env.DATABASE_URL)('dates through the app database client', () => {
  it('reads date, timestamp and timestamptz as the text the server sent', async () => {
    const [row] = await db.execute(
      sql`select '2026-03-04'::date as day,
                 '2026-03-04 05:06:07'::timestamp as local,
                 '2026-03-04 05:06:07.123+00'::timestamptz as instant`,
    )
    expect(row).toEqual({ day: '2026-03-04', instant: '2026-03-04 05:06:07.123+00', local: '2026-03-04 05:06:07' })
  })
})
