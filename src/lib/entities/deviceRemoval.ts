import { deviceRefs, rowWhere, type QueueEntry } from '$lib/powersync/queue'
import type { Transaction } from '@powersync/web'

type Removable = 'areas' | 'ascents' | 'blocks' | 'routes'

type Stashed = { row: Record<string, unknown>; table: Removable }
/** As the server's `refreshAreaType`: blocks make a sector, sub-areas an area, neither no type. */
export async function refreshDeviceAreaType(tx: Transaction, nid: number) {
  await tx.execute(
    `update areas set type = case
       when exists (select 1 from blocks where area_fk = ?1 and deleted_at is null) then 'sector'
       when exists (select 1 from areas where parent_fk = ?1 and deleted_at is null) then 'area'
     end where nid = ?1`,
    [nid],
  )
}

const rowsWhere = async (tx: Transaction, table: Exclude<Removable, 'ascents'>, column: string, nids: number[]) =>
  nids.length === 0
    ? []
    : tx.getAll<Record<string, unknown>>(
        `select * from ${table} where ${column} in (${nids.map(() => '?').join(', ')})`,
        nids,
      )

/** What deleting the row takes with it on the server: an area its sub-areas, blocks and routes, a block its routes. */
async function subtree(tx: Transaction, table: Removable, root: Record<string, unknown>): Promise<Stashed[]> {
  if (table === 'ascents') return [{ row: root, table }]
  let areas = table === 'areas' ? [root] : []
  for (let level = areas; level.length > 0; areas = [...areas, ...level]) {
    level = await rowsWhere(
      tx,
      'areas',
      'parent_fk',
      level.map((row) => row.nid as number),
    )
  }
  const blocks =
    table === 'blocks'
      ? [root]
      : await rowsWhere(
          tx,
          'blocks',
          'area_fk',
          areas.map((row) => row.nid as number),
        )
  const routes =
    table === 'routes'
      ? [root]
      : await rowsWhere(
          tx,
          'routes',
          'block_fk',
          blocks.map((row) => row.nid as number),
        )
  return [
    ...areas.map((row) => ({ row, table: 'areas' as const })),
    ...blocks.map((row) => ({ row, table: 'blocks' as const })),
    ...routes.map((row) => ({ row, table: 'routes' as const })),
  ]
}

/** The parent whose type follows its children, as the server's `refreshAreaType` after a delete or restore. */
const parentArea = (table: Removable, row: Record<string, unknown>) =>
  (table === 'areas' ? row.parent_fk : table === 'blocks' ? row.area_fk : null) as null | number

type DeleteArgs = { id: number | string }

/** A delete's optimistic write: the row and what goes with it leave the device's tables, kept aside for an Undo
 *  until the server's copy says otherwise. Deleted rows never sync, so nothing else could bring them back offline. */
export async function removeOnDevice(tx: Transaction, table: Removable, id: number | string) {
  const [where, value] = rowWhere(id)
  const root = await tx.getOptional<Record<string, unknown>>(`select * from ${table} where ${where}`, [value])
  if (root == null) return
  const stashed = await subtree(tx, table, root)
  await tx.execute('insert or replace into removed_rows (id, created_at, rows) values (?, ?, ?)', [
    root.id,
    new Date().toISOString(),
    JSON.stringify({ root: table, rows: stashed }),
  ])
  for (const { row, table: from } of stashed) await tx.execute(`delete from ${from} where id = ?`, [row.id])
  const parent = parentArea(table, root)
  if (parent != null) await refreshDeviceAreaType(tx, parent)
}

/** An Undo's optimistic write: what {@link removeOnDevice} kept aside for `uuid`, back as it was. */
export async function restoreOnDevice(tx: Transaction, uuid: string | undefined) {
  if (uuid == null) return
  const kept = await tx.getOptional<{ rows: string }>('select rows from removed_rows where id = ?', [uuid])
  if (kept == null) return
  const { root, rows } = JSON.parse(kept.rows) as { root: Removable; rows: Stashed[] }
  for (const { row, table } of rows) {
    const columns = Object.keys(row)
    await tx.execute(
      `insert or replace into ${table} (${columns.map((name) => `"${name}"`).join(', ')})
       values (${columns.map(() => '?').join(', ')})`,
      columns.map((name) => row[name]),
    )
  }
  await tx.execute('delete from removed_rows where id = ?', [uuid])
  const parent = parentArea(root, rows[0].row)
  if (parent != null) await refreshDeviceAreaType(tx, parent)
}

/** A delete's queue entry: the rows leave the device at once, and Undo pairs with it by the row's uuid. */
export const deleteEntry = (table: Removable): QueueEntry<DeleteArgs> => ({
  apply: (tx, args) => removeOnDevice(tx, table, args.id),
  cascades: true,
  removes: (args) => deviceRefs(args.id)?.[0],
  reopen: async () => undefined,
})

/** A restore's queue entry: the soft restore names its row by `key`, the hard one by the snapshot's `uuid`. */
export const restoreEntry = <Key extends string>(
  key: Key,
): QueueEntry<Record<Key, number | string> & { uuid?: string }> => {
  const restored = (args: Record<Key, number | string> & { uuid?: string }) => deviceRefs(args.uuid ?? args[key])?.[0]
  return {
    apply: (tx, args) => restoreOnDevice(tx, restored(args)),
    reopen: async () => undefined,
    restores: restored,
  }
}
