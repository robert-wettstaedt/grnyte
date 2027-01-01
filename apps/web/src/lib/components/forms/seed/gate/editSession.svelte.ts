import { page } from '$app/state'
import type { ResolvedPathname } from '$app/types'
import { rowNid } from '$lib/entities/device/deviceId.svelte'
import type { m } from '$lib/paraglide/messages'
import { dismissRefusal, refusals, refusalsAnswered } from '$lib/ui/connectivity/engine'
import { syncSearchParams } from '$lib/ui/navigation/navigation.svelte'
import type { Lists } from '@grnyte/shared/forms/takeOver'
import type { RefusedWrite } from '@grnyte/shared/forms/was'
import { subjectKey, type RowTable, type SubjectTable } from '@grnyte/shared/queue/keys'
import type { Subject } from '@grnyte/shared/queue/queue'
import { createConflicts } from '../conflicts.svelte'
import { noEditPermission } from './gate'
import { serverWait } from './serverWait.svelte'
import { takenBack } from './takenBack'

interface SeedOptions<S> {
  lists?: Lists<S>
  read?: (writes: RefusedWrite[]) => RefusedWrite[]
}

/** One edit form on `/<table>/<id>/...` (design D1): the refusal notice it was opened from (`?restore`),
 *  the seed a save sends as `was`, and what shows in place of the form (no permission, waiting). */
export function editSession<R extends { pending: boolean }, S extends Record<string, unknown>>(
  table: SubjectTable,
  row: () => null | R | undefined,
  canEdit: (row: R) => boolean,
  back: () => { href: ResolvedPathname; label: string },
  toSeed: (row: R) => S,
  notYours?: () => ReturnType<typeof m.form_noEditPermission>,
) {
  const conflicts = createConflicts(() => {
    const loaded = row()
    return loaded != null && !loaded.pending && toSeed(loaded)
  })
  let seeded: S
  // A refusal of this row kept when the form opened restores without `?restore` too (the page's Edit).
  // The row's nid, as the page resolves `[id]`: still found after a device-id URL forwards to the numbered one.
  const nid = rowNid(table as RowTable, () => page.params.id, false)
  const keptId = keptRefusal(() => subjectKey(table, nid()), 'edit')
  const param = restoreParam(keptId)
  const restoreId = $derived(param() ?? keptId())
  const wait = serverWait(row, table, nid)
  const denied = $derived.by(() => {
    const loaded = row()
    return loaded == null || canEdit(loaded) ? wait.state(back()) : noEditPermission(back(), notYours?.())
  })
  const dismiss = () => {
    if (restoreId == null) return
    void dismissRefusal(restoreId)
    dropRestoreParam()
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
    /** Sends a save from what the form loaded, or past a conflict from the device's row. */
    async save<T>(send: (basis: S) => Promise<T>) {
      const saved = await send(conflicts.basis(seeded)).catch(conflicts.note)
      dismiss()
      return saved
    },
    /** Records what the form loaded and answers the refused edits to lay on it, oldest first. `read` turns them into
     *  the form's own fields. */
    seed(values: S, { lists = {}, read = (writes) => writes }: SeedOptions<S> = {}): RefusedWrite[] {
      const refused = refusals().find((refusal) => refusal.id === restoreId)
      conflicts.add(refused?.conflicts ?? [], true)
      const stored = refused == null ? [] : (refused.writes ?? [refused.args])
      const writes = read(stored.map((args) => JSON.parse(args) as RefusedWrite))
      // Until the server's copy comes the row can show the refused value itself: a save would find nothing to send.
      seeded = row()?.pending ? takenBack(values, writes, lists) : values
      return writes
    },
    /** What a save replaces: as loaded, or from before the refused edits while the row is `pending`. */
    get seeded() {
      return seeded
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

/** `?restore`: one naming no kept refusal when the screen opens (resolved, discarded) gives way to the screen's kept
 *  refusal, which the URL then names, so the top notice steps back. Checked once: a discard's Undo relists it. */
export function restoreParam(kept: () => null | string): () => null | string {
  let checked = false
  $effect(() => {
    if (checked || !refusalsAnswered()) return
    checked = true
    const id = restoreInUrl()
    writeRestore(id != null && refusals().some((refusal) => refusal.id === id) ? id : kept())
  })
  return restoreInUrl
}

/** `?restore` as the address bar has it: a shallow write moves `page.state`, never `page.url`. */
export const restoreInUrl = () =>
  page.state?.restore !== undefined ? page.state.restore : page.url.searchParams.get('restore')

const writeRestore = (restore: null | string) => syncSearchParams({ restore: restore ?? undefined }, { restore })

/** A settled refusal's `?restore` leaves the URL, so a reload or Back restores a later one. */
export const dropRestoreParam = () => writeRestore(null)
