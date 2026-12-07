import { blockName } from '$lib/entities/block/mapper'
import { toDisplayName } from '$lib/entities/displayName'
import { subjectKey } from '$lib/entities/subject'
import type { AbstractPowerSyncDatabase } from '@powersync/web'
import type { Subject } from './queue'

/** A refusal's subject read from the device by kind and id, or nothing once it is gone. */
export async function describeRow(
  db: AbstractPowerSyncDatabase,
  table: 'areas' | 'blocks' | 'routes',
  nid: number | string | undefined,
  what: Subject['what'],
): Promise<Subject | undefined> {
  const row = await db.getOptional<{ name: null | string; order?: number; type?: null | string }>(
    table === 'areas'
      ? 'select name, type from areas where nid = ?'
      : table === 'blocks'
        ? 'select name, "order" from blocks where nid = ?'
        : 'select name from routes where nid = ?',
    [Number(nid)],
  )
  if (row == null) return undefined
  const page = subjectKey(table, Number(nid))
  if (table === 'blocks') return { kind: 'block', name: blockName(row.name ?? '', row.order ?? 0), page, what }
  const kind = table === 'routes' ? 'route' : row.type === 'sector' ? 'sector' : 'area'
  return { kind, name: toDisplayName(row.name ?? ''), page, what }
}

/** An entity edit's queue fields: what its refusal names, the form it reopens and its subject. */
export const editEntry = (table: 'areas' | 'blocks' | 'routes') => ({
  describe: (args: { id?: number | string }, db: AbstractPowerSyncDatabase) => describeRow(db, table, args.id, 'edit'),
  reopen: async (args: { id?: number | string }, db: AbstractPowerSyncDatabase) =>
    (await onDevice(db, table, args.id)) ? `/${table}/${args.id}/edit` : undefined,
  subject: (args: { id?: number | string }) => subjectKey(table, args.id),
})

/** Whether the device still holds the row a reopen link would open. */
export async function onDevice(db: AbstractPowerSyncDatabase, table: 'areas' | 'blocks' | 'routes', id: unknown) {
  return (await db.getOptional('select 1 from ' + table + ' where nid = ?', [Number(id)])) != null
}
