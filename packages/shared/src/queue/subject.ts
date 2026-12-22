import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { placeKey, subjectKey, type RowTable } from '#queue/keys'
import { deviceRefs, rowWhere, type Subject } from '#queue/queue'

const NAME_QUERY = {
  areas: (where: string) => `select nid, name, type from areas where ${where}`,
  // An ascent goes by its route's name.
  ascents: (where: string) =>
    `select a.nid, r.name from ascents a join routes r on r.nid = a.route_fk where a.${where}`,
  blocks: (where: string) => `select nid, name, "order" from blocks where ${where}`,
  routes: (where: string) => `select nid, name from routes where ${where}`,
}

const CREATE_KINDS = { areas: 'area', ascents: 'ascent', blocks: 'block', routes: 'route' } as const

/** The name and description a create typed, to copy once it is refused. */
const createdWords = (args: { description?: null | string; name?: string }): string | undefined =>
  [args.name, args.description].filter((text) => !!text).join('\n\n') || undefined

/** A refusal's subject read from the device by kind and id, or nothing once it is gone. */
export async function describeRow(
  db: AbstractPowerSyncDatabase,
  table: RowTable,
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
  if (table === 'blocks') return { kind: 'block', name: row.name ?? '', order: row.order ?? 0, page, what }
  if (table === 'ascents') return { kind: 'ascent', name: row.name ?? '', page, what }
  const kind = table === 'routes' ? 'route' : row.type === 'sector' ? 'sector' : 'area'
  return { kind, name: row.name ?? '', page, what }
}

/** An entity edit's queue fields: what its refusal names, the form it reopens and its subject. */
export const editEntry = (table: RowTable) => ({
  describe: (args: { id?: number | string }, db: AbstractPowerSyncDatabase) => describeRow(db, table, args.id, 'edit'),
  // An edit of a row made offline goes down with its create.
  refersTo: (args: { id?: number | string }) => deviceRefs(args.id),
  reopen: async (args: { id?: number | string }, db: AbstractPowerSyncDatabase) =>
    (await onDevice(db, table, args.id)) ? `/${table}/${args.id}/edit` : undefined,
  subject: (args: { id?: number | string }) => subjectKey(table, args.id),
})

/** An entity create's queue fields: its device id, its subject, and the parent named by `parent` that it waits on. */
export const createEntry = <Parent extends string>(table: RowTable, parent: Parent) => {
  type Args = Partial<Record<Parent, unknown>> & { description?: null | string; name?: string; uuid?: string }
  return {
    creates: (args: Args) => args.uuid,
    // A refused create's device row leaves at the next checkpoint; its args still name it.
    describe: async (args: Args, db: AbstractPowerSyncDatabase): Promise<Subject> =>
      (await describeRow(db, table, args.uuid, 'create')) ?? {
        kind: CREATE_KINDS[table],
        name: args.name ?? '',
        page: subjectKey(table, args.uuid),
        what: 'create',
      },
    keepsGroup: true as const,
    refersTo: (args: Args) => deviceRefs(args[parent]),
    text: createdWords,
  }
}

/** Whether the device still holds the row a reopen link would open. */
export async function onDevice(db: AbstractPowerSyncDatabase, table: RowTable, id: unknown) {
  const [where, value] = rowWhere(id)
  return (await db.getOptional(`select 1 from ${table} where ${where}`, [value])) != null
}

/** A merge's queue fields: it places both rows, waits on either made on the device, and names and reopens the source,
 *  the survivor while the source is off the device. */
export const mergeEntry = (table: 'areas' | 'blocks' | 'routes') => {
  type Args = { sourceId: number | string; survivorId: number | string }
  return {
    changes: (args: Args) => [args.sourceId, args.survivorId],
    describe: async (args: Args, db: AbstractPowerSyncDatabase) =>
      (await describeRow(db, table, args.sourceId, 'merge')) ?? describeRow(db, table, args.survivorId, 'merge'),
    places: (args: Args) => [placeKey(table, args.sourceId), placeKey(table, args.survivorId)],
    refersTo: (args: Args) => deviceRefs(args.sourceId, args.survivorId),
    reopen: async (args: Args, db: AbstractPowerSyncDatabase) =>
      (await onDevice(db, table, args.sourceId)) ? `/${table}/${args.sourceId}` : undefined,
  }
}

/** A move's queue fields, its rows under `ids` and their new parent under `parent`: it places each row and the parent, waits on any
 *  made on the device, and reopens the first row's page, where it can be moved again. */
export const moveEntry = <Ids extends string, Parent extends string>(
  table: 'areas' | 'blocks' | 'routes',
  ids: Ids,
  parent: Parent,
) => {
  const parents = table === 'routes' ? 'blocks' : 'areas'
  type Args = Record<Ids, (number | string)[]> &
    Record<Parent, null | number | string> & { undoes?: string; was?: Record<string, null | number | string> }
  return {
    changes: (args: Args) => args[ids],
    describe: (args: Args, db: AbstractPowerSyncDatabase) => describeRow(db, table, args[ids][0], 'move'),
    leaves: (args: Args) => Object.values(args.was ?? {}),
    // The destination too: a reorder of it waits on, and is refused with, a move into it.
    places: (args: Args) => [
      ...args[ids].map((id) => placeKey(table, id)),
      ...(args[parent] == null ? [] : [placeKey(parents, args[parent])]),
    ],
    refersTo: (args: Args) => deviceRefs(args[parent], ...args[ids]),
    reopen: async (args: Args, db: AbstractPowerSyncDatabase) =>
      (await onDevice(db, table, args[ids][0])) ? `/${table}/${args[ids][0]}` : undefined,
    undoes: (args: Args) => args.undoes,
  }
}
