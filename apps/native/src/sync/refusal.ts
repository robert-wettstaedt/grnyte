import en from '@grnyte/shared/messages/en'
import type { QueueEntry, Refusal, Subject } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { fill, message } from '../auth/message'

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

/** What the notice of a refused write says, a line each: the change, the reason, and what else the person must know. */
export function refusalLines({ dependents, href, message: sent, subject, writes }: Refusal): string[] {
  const lines = [subject == null ? en.queued_refusedTitle : subjectLine(subject), reason(sent)]
  if (writes != null && href == null) lines.push(en.queued_subjectGone)
  if (dependents) lines.push(message({ code: 'queued_dependents', params: { count: dependents } }))
  return lines
}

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

/** The server's reason in words: a message key, alone or as `formError` wraps it. Anything else shows as sent. */
function reason(sent: null | string): string {
  if (sent == null) return en.error_generic_title
  const error = unwrap(sent)
  const code = error?.message ?? sent
  return Object.hasOwn(en, code) ? message({ code, params: error?.params }) : code
}

/** What `formError` wrapped, or nothing for a bare key or a plain sentence. */
function unwrap(sent: string): null | { message?: string; params?: Record<string, unknown> } {
  try {
    return JSON.parse(sent) as ReturnType<typeof unwrap>
  } catch {
    return null
  }
}
