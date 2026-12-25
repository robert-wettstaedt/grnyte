import type { DigestEvent } from '$lib/entities/feed/notification/digest/digest.server'
import type { NotificationSourceType } from '$lib/entities/feed/notification/model/dto'
/**
 * The decisions the notifications cron makes, without the database it makes them against.
 *
 * Extracted from `routes/api/tasks/notifications/+server.ts` so they can be tested and mutated:
 * every one of them fails silently, deciding who hears about what, where a push lands, and how far
 * a scan may mark. None of it is visible from a run that reports success.
 */
import { blockName } from '$lib/entities/guidebook/block/model/mapper'
import { toDisplayName } from '$lib/entities/ref/displayName'
import type { Locale } from '$lib/paraglide/runtime'
import { isAscentEvent } from '@grnyte/shared/entities/feed/event/object'
import { sourceTraits } from '@grnyte/shared/push/sourceType'

/**
 * A file's parent: what it is called before a locale is chosen, and the page it lives on.
 *
 * A block's fallback name needs its order, and an ascent has neither a name nor a page of its own,
 * so it answers with its route's.
 */
export type ParentName = ({ kind: 'block'; name: string; order: number } | { kind: 'plain'; name: string }) & {
  path: string
}

const BATCH_SIZE = 4

/** Which switch governs an event: everything that is not an ascent or a person is a guidebook edit. */
export function categoryEnabled(
  event: Pick<DigestEvent, 'ascentFk' | 'subjectFk' | 'verb'>,
  settings: { notifyAscents: boolean | null; notifyCommunity: boolean | null; notifyGuidebookEdits: boolean | null },
): boolean {
  if (isAscentEvent({ ascent: event.ascentFk != null, verb: event.verb })) {
    return settings.notifyAscents !== false
  }

  if (event.subjectFk != null) {
    return settings.notifyCommunity !== false
  }

  return settings.notifyGuidebookEdits !== false
}

/**
 * Whether this person wants a push for this row.
 *
 * A reaction and a comment have switches of their own, because they arrive at a different rhythm
 * than the rest of the directed half: a busy card can produce several in an evening, and somebody
 * who wants to hear about a mention on their ascent may not want to hear about every 👍. Anything
 * else is `notifyDirected`, which is the switch it always was.
 *
 * Only PUSH. Every one of these rows is in the inbox whatever the switches say.
 */
export function directedWanted(row: {
  notifyComments: boolean | null
  notifyDirected: boolean | null
  notifyReactions: boolean | null
  sourceType: NotificationSourceType
}): boolean {
  const push = sourceTraits(row.sourceType).push
  const allowed =
    push === 'reactions' ? row.notifyReactions : push === 'comments' ? row.notifyComments : row.notifyDirected
  return allowed !== false
}

/**
 * Run `task` over `items` a few at a time, and collect the results.
 *
 * One at a time was the shape both halves had: a subscriber's queries and its HTTPS send waiting
 * on the previous subscriber's, inside a job that has five minutes.
 *
 * A fixed width rather than a queue, and no longer below the database pool. Every query here is
 * its own short pinned transaction, so the four items queue on the pool for a moment each instead
 * of holding a connection across an HTTPS send. Upgrade = one ranked query over all subscribers,
 * if the subscriber list ever outgrows the window.
 */
export async function inBatches<T, R>(items: readonly T[], task: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = []

  for (let index = 0; index < items.length; index += BATCH_SIZE) {
    results.push(...(await Promise.all(items.slice(index, index + BATCH_SIZE).map(task))))
  }

  return results
}

/** That name in one recipient's language. */
export function parentNameIn(parent: ParentName | undefined, locale: Locale): string | undefined {
  if (parent == null) {
    return undefined
  }

  return parent.kind === 'block' ? blockName(parent.name, parent.order, locale) : toDisplayName(parent.name, locale)
}

/**
 * How far a scan may safely mark, given `created_at` is not unique.
 *
 * A full scan can cut inside a group of events sharing one millisecond, and the mark is a
 * timestamp: advancing to the last row's would put the tied siblings below it forever. So a
 * truncated scan stops at the last row BEFORE the trailing tie group, which is then re-read next
 * run. The one case that cannot be handled that way is a whole window of one millisecond, where
 * stopping short would never advance at all; there the tie is taken whole, which is the lesser
 * failure (a repeat, not a silence) and needs 500 events inside one millisecond to reach.
 */
export function safeMark(scanned: readonly { createdAt: Date }[], truncated: boolean): Date {
  const last = scanned[scanned.length - 1].createdAt

  if (!truncated) {
    return last
  }

  const kept = scanned.filter((row) => row.createdAt.getTime() !== last.getTime())
  return kept.length === 0 ? last : kept[kept.length - 1].createdAt
}
