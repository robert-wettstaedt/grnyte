import type { AbstractPowerSyncDatabase } from '@powersync/common'

/** How many searches are kept. */
const KEPT = 8

export const RECENTS_SQL = `select id, text from recent_searches order by used_at desc limit ${KEPT}`

/** Keeps a search that was run, once per text whatever its case, and drops what is older than the last few. */
export async function remember(db: AbstractPowerSyncDatabase, typed: string, now = new Date().toISOString()) {
  const text = typed.trim()
  if (text === '') return
  await db.writeTransaction(async (tx) => {
    const kept = await tx.getAll<{ id: string; text: string }>('select id, text from recent_searches')
    // SQLite folds only ASCII, so the same text is found here.
    const same = kept.filter((row) => row.text.toLocaleLowerCase() === text.toLocaleLowerCase())
    for (const { id } of same) await tx.execute('delete from recent_searches where id = ?', [id])
    await tx.execute('insert into recent_searches (id, text, used_at) values (uuid(), ?, ?)', [text, now])
    await tx.execute(
      `delete from recent_searches where id not in (select id from recent_searches order by used_at desc limit ${KEPT})`,
    )
  })
}

export const forget = (db: AbstractPowerSyncDatabase, id: string) =>
  db.execute('delete from recent_searches where id = ?', [id])

export const forgetAll = (db: AbstractPowerSyncDatabase) => db.execute('delete from recent_searches')
