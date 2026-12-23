import type { AbstractPowerSyncDatabase } from '@powersync/common'
import type { Conflict, QueueEntry, Refusal } from '#queue/queue'

type Row = Pick<Refusal, 'args' | 'field' | 'id' | 'message' | 'name'> & {
  cause: null | string
  conflicts: null | string
}

/** The refused writes not dismissed yet, oldest first: one per root, a write refused with another going under it while
 *  that one is still kept. */
export async function readRefusals(
  db: AbstractPowerSyncDatabase,
  entries: Record<string, QueueEntry<never>>,
): Promise<Refusal[]> {
  const rows = await db.getAll<Row>(
    `select id, name, args, message, field, cause, conflicts from write_outcomes where status = 'refused' order by created_at`,
  )
  const kept = new Set(rows.map((row) => row.id))
  const isRoot = ({ cause, id }: Row) => cause == null || cause === id || !kept.has(cause)
  const textOf = (row: Row) => entries[row.name]?.text?.(JSON.parse(row.args) as never)
  return Promise.all(
    rows.filter(isRoot).map(async ({ cause: _, conflicts, ...row }) => {
      const entry = entries[row.name]
      const args = JSON.parse(row.args) as never
      // The root first, whatever the clock said when each was stored.
      const group = rows
        .filter((other) => other.id === row.id || other.cause === row.id)
        .sort((a, b) => Number(b.id === row.id) - Number(a.id === row.id))
      // Each edit carries the whole form, so the newest is reopened; the root's id keys the notice and its dismissal.
      const writes = entry?.subject == null ? undefined : group.map((write) => write.args)
      return {
        ...row,
        args: writes?.at(-1) ?? row.args,
        conflicts: conflicts == null ? undefined : (JSON.parse(conflicts) as Conflict[]),
        dependents: entry?.keepsGroup ? group.length - 1 : undefined,
        href: await entry?.reopen(args, db, row.field),
        subject: await entry?.describe?.(args, db),
        text:
          group
            .map(textOf)
            .filter((text) => !!text)
            .join('\n\n') || undefined,
        writes,
      }
    }),
  )
}
