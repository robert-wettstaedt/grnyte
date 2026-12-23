import { deviceSchema } from '@grnyte/shared/powersync/localTables'
import { PowerSyncDatabase } from '@powersync/node'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** An empty database with the app's tables, for a test. `remove` closes it and deletes its files. */
export async function deviceDatabase() {
  const dir = mkdtempSync(join(tmpdir(), 'grnyte-native-'))
  const db = new PowerSyncDatabase({
    database: { dbFilename: 'a.sqlite', dbLocation: dir, implementation: { type: 'node:sqlite' } },
    schema: deviceSchema,
  })
  await db.waitForReady()
  const remove = async () => {
    await db.close()
    rmSync(dir, { force: true, recursive: true })
  }
  return { db, remove }
}
