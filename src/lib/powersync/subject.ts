import { blockName } from '$lib/entities/block/mapper'
import { toDisplayName } from '$lib/entities/displayName'
import { subjectKey } from '$lib/entities/subject'
import type { AbstractPowerSyncDatabase } from '@powersync/web'
import { deviceRefs, rowWhere, type Subject } from './queue'

const NAME_QUERY = {
  areas: (where: string) => `select nid, name, type from areas where ${where}`,
  // An ascent goes by its route's name.
  ascents: (where: string) =>
    `select a.nid, r.name from ascents a join routes r on r.nid = a.route_fk where a.${where}`,
  blocks: (where: string) => `select nid, name, "order" from blocks where ${where}`,
  routes: (where: string) => `select nid, name from routes where ${where}`,
}

/** A refusal's subject read from the device by kind and id, or nothing once it is gone. */
export async function describeRow(
  db: AbstractPowerSyncDatabase,
  table: 'areas' | 'ascents' | 'blocks' | 'routes',
  nid: number | string | undefined,
  what: Subject['what'],
): Promise<Subject | undefined> {
  const [where, value] = rowWhere(nid)
  const row = await db.getOptional<{ name: null | string; nid: number; order?: number; type?: null | string }>(
    NAME_QUERY[table](where),
    [value],
  )
  if (row == null) return undefined
  // By the row's nid, as its page resolves it: an edit of a row made offline names its uuid.
  const page = subjectKey(table, row.nid)
  if (table === 'blocks') return { kind: 'block', name: blockName(row.name ?? '', row.order ?? 0), page, what }
  if (table === 'ascents') return { kind: 'ascent', name: toDisplayName(row.name ?? ''), page, what }
  const kind = table === 'routes' ? 'route' : row.type === 'sector' ? 'sector' : 'area'
  return { kind, name: toDisplayName(row.name ?? ''), page, what }
}

/** An entity edit's queue fields: what its refusal names, the form it reopens and its subject. */
export const editEntry = (table: 'areas' | 'ascents' | 'blocks' | 'routes') => ({
  describe: (args: { id?: number | string }, db: AbstractPowerSyncDatabase) => describeRow(db, table, args.id, 'edit'),
  // An edit of a row made offline goes down with its create.
  refersTo: (args: { id?: number | string }) => deviceRefs(args.id),
  reopen: async (args: { id?: number | string }, db: AbstractPowerSyncDatabase) =>
    (await onDevice(db, table, args.id)) ? `/${table}/${args.id}/edit` : undefined,
  subject: (args: { id?: number | string }) => subjectKey(table, args.id),
})

/** Whether the device still holds the row a reopen link would open. */
export async function onDevice(
  db: AbstractPowerSyncDatabase,
  table: 'areas' | 'ascents' | 'blocks' | 'routes',
  id: unknown,
) {
  const [where, value] = rowWhere(id)
  return (await db.getOptional(`select 1 from ${table} where ${where}`, [value])) != null
}
