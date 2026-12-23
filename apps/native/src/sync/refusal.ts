import en from '@grnyte/shared/messages/en'
import type { QueueEntry, Subject } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'

/** Fills a catalogue line's `{name}` places, until the language runtime does (#1301). */
export const fill = (line: string, values: Record<string, number | string>) =>
  line.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

const KIND = {
  area: en.areas_typeArea,
  ascent: en.ascents_on,
  block: en.common_block,
  route: en.common_route,
  sector: en.areas_typeSector,
}
const LINE = {
  ascent: en.queued_subjectAscent,
  comment: en.queued_subjectComment,
  create: en.queued_subjectCreate,
  edit: en.queued_subjectEdit,
  lines: en.queued_subjectLines,
  merge: en.queued_subjectMerge,
  move: en.queued_subjectMove,
  reorder: en.queued_subjectReorder,
}

/** A nameless block goes by its place in the area, anything else is "Unnamed", as on the web. */
export const displayName = (name: null | string, order?: null | number) =>
  name?.trim() || (order == null ? en.common_unnamed : `${en.common_block} ${order + 1}`)

/** What was not saved, as the web's notice words it. */
export const subjectLine = ({ kind, name, order, what }: Subject) =>
  fill(LINE[what], {
    kind: KIND[kind],
    name: displayName(name, order),
  })

/**
 * The notification for a write that ended refused, or none: the app is on screen and shows it, or the write was
 * refused under another one (`cause`), whose notification covers the group.
 */
export async function refusalNotice(
  db: AbstractPowerSyncDatabase,
  entries: Record<string, QueueEntry<never>>,
  { args, id, name }: { args: string; id: string; name: string },
  active: boolean,
): Promise<undefined | { body?: string; title: string }> {
  if (active) return undefined
  // Covered only while the write it was refused under still shows its own refusal.
  const covered = await db.getOptional(
    `select 1 from write_outcomes o join write_outcomes r on r.id = o.cause and r.status = 'refused'
       where o.id = ? and o.cause <> o.id`,
    [id],
  )
  if (covered != null) return undefined
  const subject = await entries[name]?.describe?.(JSON.parse(args) as never, db)
  return { body: subject == null ? undefined : subjectLine(subject), title: en.queued_refusedTitle }
}
