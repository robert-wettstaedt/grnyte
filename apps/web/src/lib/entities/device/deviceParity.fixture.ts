import { sql } from '$lib/infra/db/connection/testDb'
import type { useMaintainerRegion } from '$lib/infra/remote/harness/testRegion'
import type { QueueEntry } from '$lib/sync/powersync/queue/queue'
import { loadDevice } from '$lib/sync/powersync/streams/evaluate.server'
import { deviceSchema } from '@grnyte/shared/powersync/localTables'
import { PowerSyncDatabase } from '@powersync/node'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect } from 'vitest'

/** Two devices for a suite: one takes a queued write's optimistic rows, the other the server's copy after the handler
 *  ran, and `both` compares `tables` of the suite's region on each. */
export function deviceParity(fx: ReturnType<typeof useMaintainerRegion>, tables: readonly string[]) {
  let dir: string
  const dbs = {} as { device: PowerSyncDatabase; server: PowerSyncDatabase }

  const open = async (name: string) => {
    const db = new PowerSyncDatabase({
      database: { dbFilename: `${name}.sqlite`, dbLocation: dir, implementation: { type: 'node:sqlite' } },
      schema: deviceSchema,
    })
    await db.waitForReady()
    return db
  }
  const load = (db: PowerSyncDatabase) =>
    loadDevice(db, fx.user.authId, (table) => sql`select * from ${sql('public.' + table)}`)

  /** What a device holds of the region (other suites write theirs meanwhile), without an optimistic write's mark. */
  const held = async (db: PowerSyncDatabase) => {
    const rows: Record<string, unknown[]> = {}
    for (const table of tables) {
      const all = await db.getAll<Record<string, unknown>>(`select * from ${table} where region_fk = ? order by id`, [
        fx.regionId,
      ])
      rows[table] = all.map(({ pending: _, ...row }) => row)
    }
    return rows
  }

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'grnyte-device-parity-'))
    dbs.device = await open('device')
    dbs.server = await open('server')
  })
  afterAll(async () => {
    await dbs.device.close()
    await dbs.server.close()
    rmSync(dir, { force: true, recursive: true })
  })

  return {
    async both<Args>(name: string, entry: QueueEntry<Args>, args: Args) {
      await load(dbs.device)
      await dbs.device.writeTransaction((tx) => entry.apply(tx, args, fx.user.authId))
      expect((await fx.client.push(name, args)).error).toBeUndefined()
      await load(dbs.server)
      expect(await held(dbs.device)).toEqual(await held(dbs.server))
    },
    dbs,
    held,
    load,
  }
}
