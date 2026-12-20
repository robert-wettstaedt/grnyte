import type { FormStore } from '$lib/components/forms/core/store.svelte'
import type { FormWait } from '$lib/components/forms/seed/gate/gate'
import type { Refusal } from '$lib/sync/powersync/queue/queue'
import { refusals, refusalsAnswered, requeueRefusal } from '$lib/ui/connectivity/engine'

/** The refused edit's form, restoring it. */
export const restoreHref = ({ href, id }: { href: string; id: string }) =>
  `${href}${href.includes('?') ? '&' : '?'}restore=${id}`

/** The refused edit kept for an entity page (`routes:4`; a topo's lines show on its block's). */
export const keptEdit = (page: string) =>
  refusals().find(({ subject }) => subject?.page === page && (subject.what === 'edit' || subject.what === 'lines'))

/** The fields naming a create's parent, which a refusal of the parent names. */
const PARENT_FIELDS = new Set(['areaId', 'blockId', 'parentFk'])

export interface Reopened<Input> {
  args: Partial<Input> & { uuid: string }
  parentIssue: string | undefined
  requeue: () => Promise<unknown>
}

/** Holds an add form opened to restore `restoreId` until the refusals are read: before them it would open blank. */
export function refusalsWait(restoreId: null | string): FormWait {
  const read = () => restoreId == null || refusalsAnswered()
  return {
    notFound: '',
    resource: {
      get data() {
        return read() ? { id: 'refusals' } : undefined
      },
      get phase() {
        return read() ? { empty: false, kind: 'answered' as const } : { kind: 'loading' as const }
      },
    },
    whole: false,
  }
}

/** A refused create kept with its group, reopened in its add form (`?restore`): what was typed, under its uuid, its
 *  refusal on the field it names, and `requeue` for what waits on it, once the create is queued again. Called from
 *  the form's seed, behind {@link refusalsWait}. */
export function reopenCreate<Input extends Record<string, unknown>>(
  store: Pick<FormStore<Input, unknown>, 'fields' | 'setIssue'>,
  restoreId: null | string,
): Reopened<Input> | undefined {
  const kept = refusals().find(({ dependents, id }) => id === restoreId && dependents != null)
  if (kept == null) return undefined
  const { field, message } = kept
  // A parent refusal shows on the "Belongs to" row; seeding a form clears its issues, so a mark lands after the seed.
  const parentIssue = field != null && PARENT_FIELDS.has(field) ? (message ?? undefined) : undefined
  if (message != null && parentIssue == null) queueMicrotask(() => store.setIssue(field, message))
  return {
    args: JSON.parse(kept.args) as Partial<Input> & { uuid: string },
    parentIssue,
    requeue: () => requeueRefusal(kept.id),
  }
}

/** An edit's refusal already shows on its entity page (the review line) and on the form restoring it. */
export const shownOnPage = (
  { href, id, subject }: Pick<Refusal, 'href' | 'id' | 'subject'>,
  pathname: string,
  restore: null | string,
) =>
  (subject?.what === 'edit' || subject?.what === 'lines') &&
  (pathname === `/${subject.page.replace(':', '/')}` ||
    (href != null && pathname === href.split('?')[0] && restore === id))
