import type { QueueEntry, Refusal, Subject } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { isMessage, message } from '../auth/message'
import { m } from '../paraglide/messages'

const KIND = {
  area: m.areas_typeArea,
  ascent: m.ascents_on,
  block: m.common_block,
  route: m.common_route,
  sector: m.areas_typeSector,
}
const LINE = {
  ascent: m.queued_subjectAscent,
  comment: m.queued_subjectComment,
  create: m.queued_subjectCreate,
  edit: m.queued_subjectEdit,
  lines: m.queued_subjectLines,
  merge: m.queued_subjectMerge,
  move: m.queued_subjectMove,
  reorder: m.queued_subjectReorder,
}

/** A nameless block goes by its place in the area, anything else is "Unnamed", as on the web. */
export const displayName = (name: null | string, order?: null | number) =>
  name?.trim() || (order == null ? m.common_unnamed() : `${m.common_block()} ${order + 1}`)

/** What was not saved, as the web's notice words it. */
export const subjectLine = ({ kind, name, order, what }: Subject) =>
  LINE[what]({
    kind: KIND[kind](),
    name: displayName(name, order),
  })

/** The server's reason in words: a message key, alone or as `formError` wraps it. Anything else shows as sent. */
export function reason(sent: null | string): string {
  if (sent == null) return m.error_generic_title()
  const code = codeOf(sent)
  return isMessage(code) ? message({ code, params: unwrap(sent)?.params }) : code
}

/** The message key the server sent, alone or as `formError` wraps it, or its plain sentence. */
export const codeOf = (sent: string) => unwrap(sent)?.message ?? sent

/** What the notice of a refused write says, a line each: the change, the reason, and what else the person must know. */
export function refusalLines({ dependents, href, message: sent, subject, writes }: Refusal): string[] {
  const lines = [subject == null ? m.queued_refusedTitle() : subjectLine(subject), reason(sent)]
  if (writes != null && href == null) lines.push(m.queued_subjectGone())
  if (dependents) lines.push(m.queued_dependents({ count: dependents }))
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
  return { body: subject == null ? undefined : subjectLine(subject), title: m.queued_refusedTitle() }
}

/** What `formError` wrapped, or nothing for a bare key or a plain sentence. */
function unwrap(sent: string): null | { message?: string; params?: Record<string, unknown> } {
  try {
    return JSON.parse(sent) as ReturnType<typeof unwrap>
  } catch {
    return null
  }
}
