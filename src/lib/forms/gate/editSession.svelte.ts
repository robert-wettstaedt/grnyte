import { page } from '$app/state'
import type { ResolvedPathname } from '$app/types'
import { subjectKey, type SubjectTable } from '$lib/entities/subject'
import type { Subject } from '$lib/powersync/queue'
import { dismissRefusal, refusals, refusalsAnswered } from '$lib/state/engine'
import { createConflicts } from '../conflicts.svelte'
import type { RefusedWrite } from '../was'
import { noEditPermission } from './gate'
import { serverWait } from './serverWait.svelte'

/** One edit form on `/<table>/<id>/...` (design D1): the refusal notice it was opened from (`?restore`),
 *  the seed a save sends as `was`, and what shows in place of the form (no permission, waiting). */
export function editSession<R extends { pending: boolean }, S extends Record<string, unknown>>(
  table: SubjectTable,
  row: () => null | R | undefined,
  canEdit: (row: R) => boolean,
  back: () => { href: ResolvedPathname; label: string },
  toSeed: (row: R) => S,
) {
  const conflicts = createConflicts(() => {
    const loaded = row()
    return loaded != null && !loaded.pending && toSeed(loaded)
  })
  let seeded: S
  // A refusal of this row kept when the form opened restores without `?restore` too (the page's Edit).
  const keptId = keptRefusal(() => subjectKey(table, page.params.id), 'edit')
  const restoreId = $derived(page.url.searchParams.get('restore') ?? keptId())
  const wait = serverWait(row, table, () => page.params.id)
  const denied = $derived.by(() => {
    const loaded = row()
    return loaded == null || canEdit(loaded) ? wait.state(back()) : noEditPermission(back())
  })
  const dismiss = () => {
    if (restoreId != null) void dismissRefusal(restoreId)
  }

  return {
    /** The fields a refusal said someone else changed meanwhile. */
    conflicts,
    get denied() {
      return denied
    },
    /** Clears the notice the form was opened from, once its edit went out again. */
    dismiss,
    get restoreId() {
      return restoreId
    },
    /** Sends a save from what the form loaded, or past a clash from the device's row. */
    async save<T>(send: (basis: S) => Promise<T>) {
      const saved = await send(conflicts.basis(seeded)).catch(conflicts.note)
      dismiss()
      return saved
    },
    /** Records what the form loaded and answers the refused edits to lay on it, oldest first. */
    seed(values: S): RefusedWrite[] {
      seeded = values
      const refused = refusals().find((refusal) => refusal.id === restoreId)
      conflicts.add(refused?.conflicts ?? [], true)
      return (refused == null ? [] : (refused.writes ?? [refused.args])).map((args) => JSON.parse(args) as RefusedWrite)
    },
  }
}

/** The id of a refusal of `page` (`routes:4`) kept when a screen opened, or null. Decided once: an online save's own
 *  refusal passes through the list before it is settled. */
export function keptRefusal(page: () => string, what: Subject['what']): () => null | string {
  let kept: null | string | undefined
  return () => {
    if (kept === undefined && refusalsAnswered()) {
      kept = refusals().find(({ subject }) => subject?.what === what && subject.page === page())?.id ?? null
    }
    return kept ?? null
  }
}
