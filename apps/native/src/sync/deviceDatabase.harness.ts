import { deviceSchema } from '@grnyte/shared/powersync/localTables'
import { PowerSyncDatabase } from '@powersync/node'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** A database with the app's tables and what `seed` puts in them, for a test. `remove` closes it and deletes its files. */
export async function deviceDatabase(seed: readonly string[] = []) {
  const dir = mkdtempSync(join(tmpdir(), 'grnyte-native-'))
  const db = new PowerSyncDatabase({
    database: { dbFilename: 'a.sqlite', dbLocation: dir, implementation: { type: 'node:sqlite' } },
    schema: deviceSchema,
  })
  await db.waitForReady()
  for (const sql of seed) await db.execute(sql)
  const remove = async () => {
    await db.close()
    rmSync(dir, { force: true, recursive: true })
  }
  return { db, remove }
}
